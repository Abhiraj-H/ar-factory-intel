"use client";

type ArController = {
  orientation: string;
  options: { orientation: string };
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  videoLuma?: Uint8Array;
  videoSize: number;
  dataHeap?: Uint8Array;
  _copyImageToHeap: (image?: HTMLVideoElement | ImageData) => boolean;
  __cropping?: boolean;
};

type ArSession = {
  arSource?: { domElement?: HTMLVideoElement };
  arContext?: { arController?: ArController | null };
};

/**
 * Replace ARToolKit's frame copy so a camera frame that is not 4:3 is centre-cropped to 4:3
 * instead of stretched. AR.js lays the 3D canvas out as the centre 4:3 of the video on a portrait
 * page, so the cropped region is exactly the part the overlay covers.
 */
function cropFramesToFourByThree(controller: ArController) {
  if (controller.__cropping) return;
  controller.__cropping = true;
  controller._copyImageToHeap = function copy(this: ArController, image?: HTMLVideoElement | ImageData) {
    if (!image || "data" in image) return false;
    const { canvas, ctx } = this;
    const width = canvas.width;
    const height = canvas.height;
    const sourceWidth = image.videoWidth;
    const sourceHeight = image.videoHeight;
    if (!sourceWidth || !sourceHeight) return false;
    const portrait = this.orientation === "portrait";
    // Portrait frames go in a centred 3:4 band, as ARToolKit's own portrait mode does.
    const bandWidth = portrait ? (height * height) / width : width;
    const targetAspect = bandWidth / height;
    let sx = 0;
    let sy = 0;
    let sw = sourceWidth;
    let sh = sourceHeight;
    if (sourceWidth / sourceHeight > targetAspect) {
      sw = sourceHeight * targetAspect;
      sx = (sourceWidth - sw) / 2;
    } else {
      sh = sourceWidth / targetAspect;
      sy = (sourceHeight - sh) / 2;
    }
    ctx.save();
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(image, sx, sy, sw, sh, (width - bandWidth) / 2, 0, bandWidth, height);
    ctx.restore();
    const pixels = ctx.getImageData(0, 0, width, height).data;
    if (this.videoLuma) {
      for (let i = 0, p = 0; i < this.videoSize; i++, p += 4) {
        const r = pixels[p];
        const g = pixels[p + 1];
        const b = pixels[p + 2];
        this.videoLuma[i] = (r + r + r + b + g + g + g + g) >> 3;
      }
    }
    if (!this.dataHeap) return false;
    this.dataHeap.set(pixels);
    return true;
  };
}

/**
 * AR.js decides whether to process frames as portrait or landscape from the video element's CSS
 * box, not the camera's real frame size. When the two disagree (a landscape camera stream on a
 * portrait page, which several phones and browsers deliver), the tracker squeezes each frame,
 * reads the square tag as a narrow rectangle and tilts every twin onto its side. This keeps the
 * tracker on the camera's actual orientation, including after the phone is rotated.
 */
export function keepTrackerOrientation(scene: HTMLElement) {
  const sync = () => {
    const session = (scene as HTMLElement & { systems?: { arjs?: { _arSession?: ArSession | null } } }).systems?.arjs?._arSession;
    const video = session?.arSource?.domElement;
    const controller = session?.arContext?.arController;
    if (!video?.videoWidth || !controller) return;
    cropFramesToFourByThree(controller);
    const orientation = video.videoWidth >= video.videoHeight ? "landscape" : "portrait";
    if (controller.orientation !== orientation) {
      controller.orientation = orientation;
      controller.options.orientation = orientation;
    }
  };
  const timer = window.setInterval(sync, 500);
  window.addEventListener("resize", sync);
  return () => {
    window.clearInterval(timer);
    window.removeEventListener("resize", sync);
  };
}

let cameraPatched = false;

/**
 * AR.js tracks on a 4:3 frame and stretches whatever the camera sends to fit, so a 16:9 stream
 * (common on phones) makes square tags look narrow and tilts the pose. Ask every camera request
 * for 4:3, cropping if needed; "ideal" means a camera that cannot comply still starts.
 */
export function preferFourByThreeCamera() {
  const media = navigator.mediaDevices;
  if (cameraPatched || !media?.getUserMedia) return;
  cameraPatched = true;
  const original = media.getUserMedia.bind(media);
  media.getUserMedia = (constraints?: MediaStreamConstraints) => {
    if (constraints?.video && typeof constraints.video === "object") {
      constraints = {
        ...constraints,
        video: { ...constraints.video, aspectRatio: { ideal: 4 / 3 }, resizeMode: "crop-and-scale" } as MediaTrackConstraints,
      };
    }
    return original(constraints);
  };
}
