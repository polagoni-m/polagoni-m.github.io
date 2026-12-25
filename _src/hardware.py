"""'On real hardware' section. Photos and clips: drop files into media/hardware/<slot>/ and rebuild.
Slots: cobra, drive, boards, wiring, bench, build. Images (jpg/png/webp) and .mp4 clips are picked up in name order;
optional caption.txt lines are "<file stem>: caption". An empty slot renders nothing (HW_SLOTS=1 outlines the free spots)."""
import html
import os
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
e = lambda s: html.escape(str(s), quote=True)
SHOW = bool(os.environ.get("HW_SLOTS"))

CARDS = [
    ("boards", "Microcontrollers", "Firmware on real boards",
     "Programmed and configured microcontrollers to read sensors and drive motors, plus the Python and C++ on the PC that commands them and logs their data.",
     ["Arduino", "STM32", "ESP32", "Raspberry Pi Pico", "UART / USB / CAN"]),
    ("wiring", "Wiring & soldering", "Harnesses, joints and panels",
     "Hand-soldered wires, connectors and through-hole parts, crimped connectors, built a wire harness and wired a control panel in the lab.",
     ["Soldering", "Crimping", "Wire harness", "Terminal blocks", "Contactors & relays", "PLC I/O"]),
    ("bench", "Bench & measurement", "Measure it, then trust it",
     "Used in labs and on the bench to power, probe and measure real circuits and parts.",
     ["Oscilloscope", "Logic analyzer", "Multimeter", "Function generator", "Bench supply", "Electronic load", "Calipers & micrometers"]),
    ("build", "PLC & fabrication", "Programmed, printed, fixtured",
     "Programmed a Siemens PLC in the lab, designed and 3D-printed mounts and fixtures, and built a physical test fixture.",
     ["Siemens PLC", "3D printing", "SolidWorks", "Test fixture"]),
]


def shots(slot):
    d = ROOT / "media" / "hardware" / slot
    if not d.is_dir():
        return []
    cap = d / "caption.txt"
    caps = dict((a.strip(), b.strip()) for a, s, b in (l.partition(":") for l in (cap.read_text(encoding="utf-8").splitlines() if cap.exists() else [])) if s)
    return [(f, caps.get(f.stem, "")) for f in sorted(d.iterdir()) if f.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp", ".mp4") and not f.stem.endswith("-poster")]


def photo(f, slot):
    """Upright, web-sized copy without the camera's metadata (phone photos carry GPS)."""
    from PIL import Image, ImageOps
    out = ROOT / "images" / "hardware" / f"{slot}-{f.stem}.webp"
    if not out.exists() or out.stat().st_mtime < f.stat().st_mtime:
        out.parent.mkdir(parents=True, exist_ok=True)
        im = ImageOps.exif_transpose(Image.open(f)).convert("RGB")
        im.thumbnail((1200, 1200))
        im.save(out, "WEBP", quality=78, method=6)
    return out.relative_to(ROOT).as_posix()


def gallery(slot, alt):
    items = ""
    for f, cap in shots(slot):
        rel = f.relative_to(ROOT).as_posix()
        if f.suffix.lower() == ".mp4":
            m = f'<video class="lazyvid" muted loop playsinline preload="none" aria-label="{e(cap or alt)}"><source data-src="{e(rel)}" type="video/mp4"></video>'
        else:
            m = f'<img src="{e(photo(f, slot))}" alt="{e(cap or alt)}" loading="lazy" decoding="async">'
        items += f'<figure>{m}{f"<figcaption>{e(cap)}</figcaption>" if cap else ""}</figure>'
    if not items and SHOW:
        items = f'<figure class="hw-empty"><span>Your photo or clip<br><b>media/hardware/{slot}/</b></span></figure>'
    return f'<div class="hw-shots">{items}</div>' if items else ""


def section(by, video_tag, arrow):
    clip = {pathlib.Path(c["mp4"]).stem: c for c in by["cobra-rtab-slam"]["_clips"]}
    drive = by["vehicle-imu-spectral-analysis"]
    li = lambda xs: "".join(f"<li>{e(x)}</li>" for x in xs)
    mine = [("Compute", "Jetson Orin NX set up from the OS up: drivers, CUDA, ROS 2"),
            ("Vision", "RealSense D435i integrated and calibrated, TF tree and URDF aligned to the robot body"),
            ("Power", "Wiring and power for the onboard electronics"),
            ("Motion", "Joint motors configured")]
    part = "".join(f"<div><dt>{e(a)}</dt><dd>{e(b)}</dd></div>" for a, b in mine)
    cards = "".join(f'''
        <article class="hw-card reveal">{gallery(s, t)}
          <span class="hw-k mono">{e(k)}</span><h3>{e(t)}</h3><p>{e(d)}</p><ul class="tags">{li(tags)}</ul>
        </article>''' for s, k, t, d, tags in CARDS)
    return f'''<article class="hw-lead reveal">
        <figure class="hw-media">{video_tag(clip["cobra-rtab-slam-3"], "lazyvid")}<figcaption>COBRA sidewinding across the lab floor</figcaption></figure>
        <div class="hw-copy">
          <span class="hw-k mono">Team of 4 &middot; I led the hardware side</span>
          <h3>COBRA, an 11-joint snake robot</h3>
          <p>We put RTAB-Map SLAM onboard a robot that moves by sidewinding, and measured it against OptiTrack ground truth. My part was the hardware:</p>
          <dl class="hw-part">{part}</dl>
          <div class="slide-links"><button type="button" class="btn primary open-detail magnetic" data-repo="cobra-rtab-slam">Open project {arrow}</button></div>
          <p class="hw-bg">COBRA is a Northeastern research robot. <a class="link" href="https://news.northeastern.edu/2022/12/07/snake-robot-nasa-moon/" target="_blank" rel="noopener">Background on the robot</a></p>
        </div>
      </article>
      <div class="hw-pair">
        <figure class="hw-tile reveal">{video_tag(clip["cobra-rtab-slam-4"], "lazyvid")}<figcaption><b>The map</b>RTAB-Map building the lab as COBRA crosses it, 6x</figcaption></figure>
        <figure class="hw-tile hw-plot reveal"><img src="images/hardware/cobra-optitrack.webp" alt="COBRA's SLAM path in red, closely following the OptiTrack ground-truth path in blue" loading="lazy" decoding="async" width="759" height="759"><figcaption><b>The check</b>SLAM path (red) on OptiTrack ground truth (blue): APE RMSE 0.099 m, RPE RMSE 0.041 m over 1,093 pose pairs</figcaption></figure>
      </div>{gallery("cobra", "COBRA snake robot")}
      <div class="hw-grid">
        <article class="hw-card hw-wide reveal">
          <figure class="hw-media">{video_tag(drive["_clips"][0], "lazyvid")}</figure>
          <div><span class="hw-k mono">Recorded by me &middot; real car</span><h3>A city drive, instrumented</h3>
          <p>I recorded this drive in ROS 2 with a VectorNav VN-100 IMU and a GPS, then showed the car&rsquo;s vibration tracking its speed.</p>
          <ul class="tags">{li(["VN-100 IMU, 40 Hz", "GPS, 1 Hz", "36,799 IMU samples", "ROS 2 bags"])}</ul>
          <button type="button" class="btn open-detail" data-repo="vehicle-imu-spectral-analysis">Open project {arrow}</button>{gallery("drive", "Car recording setup")}</div>
        </article>{cards}
      </div>
      <p class="hw-foot">Also at DRDL, Hyderabad: wired, tested and measured electronic circuits on the bench during my internship.</p>'''
