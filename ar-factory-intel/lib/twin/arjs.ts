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

type ArSource = {
  domElement?: HTMLVideoElement;
  onResizeElement: () => void;
  copyElementSizeTo: (element: HTMLElement) => void;
  __fitted?: boolean;
};

type ArSession = {
  arSource?: ArSource;
  arContext?: { arController?: ArController | null };
};

/** The part of a camera frame the tracker uses: the centre 4:3 (landscape) or 3:4 (portrait). */
function trackedRegion(width: number, height: number, portrait: boolean) {
  const aspect = portrait ? 3 / 4 : 4 / 3;
  if (width / height > aspect) {
    const sw = height * aspect;
    return { sx: (width - sw) / 2, sy: 0, sw, sh: height };
  }
  const sh = width / aspect;
  return { sx: 0, sy: (height - sh) / 2, sw: width, sh };
}

/**
 * Replace ARToolKit's frame copy so a camera frame that is not 4:3 is centre-cropped to 4:3
 * instead of stretched, which would make square tags look narrow and tilt every pose.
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
    const { sx, sy, sw, sh } = trackedRegion(sourceWidth, sourceHeight, portrait);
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
 * Show the whole camera frame, fitted to the screen like a camera app's 4:3 mode, and line the 3D
 * canvas up with exactly the part the tracker sees. AR.js's own layout fills the screen's height,
 * which on a tall phone keeps only the middle third of the picture and looks heavily zoomed.
 */
function fitToScreen(scene: HTMLElement, source: ArSource, controller: ArController | null | undefined) {
  let applied = "";
  source.copyElementSizeTo = () => undefined;
  source.onResizeElement = () => {
    const video = source.domElement;
    if (!video?.videoWidth) return;
    const { videoWidth, videoHeight } = video;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const scale = Math.min(viewportWidth / videoWidth, viewportHeight / videoHeight);
    const width = videoWidth * scale;
    const height = videoHeight * scale;
    const left = (viewportWidth - width) / 2;
    const top = (viewportHeight - height) / 2;
    const portrait = controller ? controller.orientation === "portrait" : videoWidth < videoHeight;
    const region = trackedRegion(videoWidth, videoHeight, portrait);
    // The tracker's frame is always 4:3; a portrait region is its centre band.
    const canvasHeight = region.sh * scale;
    const canvasWidth = (canvasHeight * 4) / 3;
    const canvasLeft = left + (region.sx + region.sw / 2) * scale - canvasWidth / 2;
    const canvasTop = top + region.sy * scale;
    const key = [width, height, left, top, canvasWidth, canvasHeight, canvasLeft, canvasTop].map(Math.round).join();
    if (key === applied) return;
    applied = key;
    Object.assign(video.style, { width: `${width}px`, height: `${height}px`, top: "0px", left: "0px", marginLeft: `${left}px`, marginTop: `${top}px` });
    Object.assign(document.body.style, { width: `${canvasWidth}px`, height: `${canvasHeight}px`, marginLeft: `${canvasLeft}px`, marginTop: `${canvasTop}px` });
    // Size the scene itself too: its percentage height does not always resolve against <body>.
    Object.assign(scene.style, { width: `${canvasWidth}px`, height: `${canvasHeight}px` });
    // A resize event makes A-Frame size its renderer to the scene.
    window.dispatchEvent(new Event("resize"));
  };
}

/**
 * Tune a running AR.js session:
 * - Process frames in the camera's real orientation. AR.js guesses it from the video element's
 *   CSS box, and a wrong guess squeezes every frame and lays the twins on their side.
 * - Crop rather than stretch frames that are not 4:3.
 * - Fit the whole camera picture on screen instead of AR.js's zoomed-in fill.
 */
export function tuneArSession(scene: HTMLElement) {
  const sync = () => {
    const session = (scene as HTMLElement & { systems?: { arjs?: { _arSession?: ArSession | null } } }).systems?.arjs?._arSession;
    const source = session?.arSource;
    const video = source?.domElement;
    const controller = session?.arContext?.arController;
    if (source && !source.__fitted) {
      source.__fitted = true;
      fitToScreen(scene, source, controller);
    }
    if (!video?.videoWidth || !controller) return;
    cropFramesToFourByThree(controller);
    const orientation = video.videoWidth >= video.videoHeight ? "landscape" : "portrait";
    if (controller.orientation !== orientation) {
      controller.orientation = orientation;
      controller.options.orientation = orientation;
    }
    source?.onResizeElement();
  };
  const timer = window.setInterval(sync, 300);
  window.addEventListener("resize", sync);
  return () => {
    window.clearInterval(timer);
    window.removeEventListener("resize", sync);
    document.body.removeAttribute("style");
  };
}

let cameraPatched = false;

/**
 * AR.js asks for a landscape size (e.g. 1280x960). On a phone held upright that can make the
 * browser crop a wide strip out of the tall sensor image. Ask in the page's orientation instead,
 * and only for sizes the camera really has (no synthetic cropping).
 */
export function requestCameraInPageOrientation() {
  const media = navigator.mediaDevices;
  if (cameraPatched || !media?.getUserMedia) return;
  cameraPatched = true;
  const original = media.getUserMedia.bind(media);
  media.getUserMedia = (constraints?: MediaStreamConstraints) => {
    const video = constraints?.video;
    if (video && typeof video === "object") {
      const next: MediaTrackConstraints & { resizeMode?: string } = { ...video, resizeMode: "none" };
      if (window.innerHeight > window.innerWidth && video.width && video.height) {
        next.width = video.height;
        next.height = video.width;
      }
      constraints = { ...constraints, video: next };
    }
    return original(constraints);
  };
}
