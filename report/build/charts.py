import sys, numpy as np, pandas as pd, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
R, OUT = sys.argv[1], sys.argv[2]
plt.rcParams.update({"font.family": "Times New Roman", "font.size": 11, "axes.spines.top": False, "axes.spines.right": False})
# Hydraulic rig: per-cycle mean TS1 with cooler condition
ts1 = np.loadtxt(f"{R}/hydraulic/TS1.txt").mean(axis=1)
vs1 = np.loadtxt(f"{R}/hydraulic/VS1.txt").mean(axis=1)
prof = np.loadtxt(f"{R}/hydraulic/profile.txt")
cool = prof[:, 0]
fig, ax = plt.subplots(2, 1, figsize=(6.6, 4.4), sharex=True)
for a in ax:
    for lo, hi, lab, shade in [(0, 732, "Cooler 3%", "0.82"), (732, 1464, "Cooler 20%", "0.91"), (1464, 2205, "Cooler 100%", "1.0")]:
        a.axvspan(lo, hi, color=shade, lw=0)
ax[0].plot(ts1, color="black", lw=0.7)
ax[0].axhline(40.4, ls="--", color="black", lw=0.8); ax[0].text(2200, 40.9, "Alarm 40.4 °C", ha="right", fontsize=9)
ax[0].axhline(50.3, ls=":", color="black", lw=0.8); ax[0].text(2200, 50.8, "Trip 50.3 °C", ha="right", fontsize=9)
ax[0].set_ylabel("Oil temp. TS1 (°C)")
for x, lab in [(366, "Cooler 3%"), (1098, "Cooler 20%"), (1834, "Cooler 100%")]:
    ax[0].text(x, 59, lab, ha="center", fontsize=9)
ax[0].set_ylim(33, 61)
ax[1].plot(vs1, color="black", lw=0.7)
ax[1].set_ylabel("Vibration VS1 (mm/s)"); ax[1].set_xlabel("Load cycle (60 s each)")
fig.tight_layout(); fig.savefig(f"{OUT}/chart_hydraulic.png", dpi=220); plt.close(fig)
# MetroPT-3: 15 July 2020
df = pd.read_csv(f"{R}/metropt3/MetroPT3(AirCompressor).csv", usecols=["timestamp", "Oil_temperature", "Motor_current"], parse_dates=["timestamp"])
df = df.set_index("timestamp").sort_index()
w = df.loc["2020-07-15 06:00":"2020-07-15 21:00"].resample("1min").mean()
w["cur30"] = w["Motor_current"].rolling(30, min_periods=15).mean()
fig, ax = plt.subplots(2, 1, figsize=(6.6, 4.4), sharex=True)
for a in ax:
    a.axvspan(pd.Timestamp("2020-07-15 14:30"), pd.Timestamp("2020-07-15 19:00"), color="0.85", lw=0)
ax[0].plot(w.index, w["Oil_temperature"], color="black", lw=0.7)
ax[0].axhline(76.1, ls="--", color="black", lw=0.8); ax[0].axhline(85, ls=":", color="black", lw=0.8)
ax[0].text(w.index[5], 76.8, "Alarm 76.1 °C", fontsize=9); ax[0].text(w.index[5], 85.7, "Trip 85 °C", fontsize=9)
ax[1].text(pd.Timestamp("2020-07-15 16:45"), 3.0, "Logged air leak", ha="center", fontsize=9)
ax[0].set_ylabel("Oil temperature (°C)")
ax[1].plot(w.index, w["cur30"], color="black", lw=0.9)
ax[1].axhline(5.67, ls="--", color="black", lw=0.8); ax[1].text(w.index[5], 5.8, "Alarm 5.67 A", fontsize=9)
ax[1].set_ylabel("Motor current,\n30-min mean (A)"); ax[1].set_xlabel("Time on 15 July 2020")
import matplotlib.dates as md
ax[1].xaxis.set_major_formatter(md.DateFormatter("%H:%M"))
fig.tight_layout(); fig.savefig(f"{OUT}/chart_compressor.png", dpi=220); plt.close(fig)
print(w["Oil_temperature"].max())
