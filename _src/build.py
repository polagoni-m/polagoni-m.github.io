"""Builds index.html from projects.json. Run: python _src/build.py"""
import hashlib
import html
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "_src"
DATA = json.loads((SRC / "projects.json").read_text(encoding="utf-8"))
SITE = "https://mayankpolagoni.space/"
GH = "https://github.com/polagoni-m/"

e = lambda s: html.escape(str(s), quote=True)

AREAS = [  # key, label
    ("controls", "Controls"),
    ("embedded", "Embedded"),
    ("perception", "Perception"),
    ("slam", "SLAM & Localization"),
    ("planning", "Planning"),
    ("learning", "Robot Learning"),
    ("manipulation", "Manipulation"),
    ("test", "Test & Validation"),
    ("automation", "Automation & PLC"),
    ("hardware", "Hardware & EE"),
    ("systems", "Systems & Infra"),
]

ICON = {
    "code": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/></svg>',
    "doc": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></svg>',
    "mail": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
    "phone": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>',
    "linkedin": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/></svg>',
    "download": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m0 0-4-4m4 4 4-4M4 21h16"/></svg>',
    "arrow": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>',
}

TILES = [
    ("controls", "Controls & estimation",
     "PID and state-space design, MPC and LQR, EKF/UKF, system identification and motor control, from MATLAB/Simulink to C.",
     '<path d="M3 17c3 0 3-10 6-10s3 10 6 10 3-6 6-6"/><path d="M3 21h18"/>'),
    ("embedded", "Embedded & firmware",
     "Zephyr RTOS firmware, CAN, J1939 and UDS, embedded Linux with Buildroot, U-Boot and kernel drivers.",
     '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>'),
    ("perception slam", "Perception & SLAM",
     "LiDAR-camera detection, tracking, LiDAR odometry with loop closure, and ONNX/TensorRT inference benchmarks.",
     '<circle cx="12" cy="12" r="3"/><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/>'),
    ("planning learning manipulation", "Planning & robot learning",
     "MPPI and minimum-snap trajectories, multi-agent path finding, RL locomotion and imitation-learned manipulation.",
     '<circle cx="5" cy="19" r="2"/><circle cx="19" cy="5" r="2"/><path d="M7 19c6 0 4-7 10-7M17 5c-5 0-5 3-8 5"/>'),
    ("test", "Test, validation & HIL",
     "Requirements-traced tests, HIL/SIL benches, SCPI instrument drivers, SPC and reliability analysis, CI on every repo.",
     '<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/>'),
    ("automation hardware", "Automation & electrical",
     "IEC 61131-3 PLC logic with Modbus HMIs, motor-driver PCB design, power-electronics and EPS studies.",
     '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'),
]

COURSES = [  # code, title, term, items (title, desc, code_url, report_url)
    ("CS 5330", "Pattern Recognition & Computer Vision", "Spring 2026", [
        ("Video special effects", "Real-time C++/OpenCV filter pipeline on a live webcam feed: separable filters and colour manipulation.", "cs-5330/01-video-effects", "cs-5330/01-video-effects/CS%205330%20Project-1%20Report.pdf"),
        ("Content-based image retrieval", "Hand-crafted features (histograms, texture) compared with ResNet18 embeddings for similarity search.", "cs-5330/02-cbir", "cs-5330/02-cbir/CS%205330%20Project-2%20Report.pdf"),
        ("Real-time 2D object recognition", "Thresholding, morphology, region segmentation, features and a classifier with a persistent training database.", "cs-5330/03-2d-recognition", "cs-5330/03-2d-recognition/CS%205330%20Project-3%20Report.pdf"),
        ("Camera calibration & AR", "Checkerboard intrinsic calibration and real-time AR overlays with solvePnP.", "cs-5330/04-camera-ar", "cs-5330/04-camera-ar/CS%205330%20Project-4%20Report.pdf"),
        ("Recognition with deep networks", "CNN on MNIST, Vision Transformer ablations, transfer learning to Greek letters, Gabor front-end.", "cs-5330/05-deep-networks", "cs-5330/05-deep-networks/CS%205330%20Project-5%20Report.pdf"),
    ]),
    ("EECE 5554", "Robotic Sensing & Navigation", "Fall 2024", [
        ("ROS 2 GPS driver", "ROS 2 device driver parsing $GPGGA NMEA messages from a GPS puck.", "eece-5554/01-gps-driver", "eece-5554/01-gps-driver/report/LAB1_Report.pdf"),
        ("RTK GPS", "RTK fix performance compared with standard GPS in static and walking runs.", "eece-5554/02-rtk-gps", "eece-5554/02-rtk-gps/report/Lab2_Description.pdf"),
        ("IMU noise characterization", "Allan deviation on a 5-hour stationary recording: angle random walk, rate random walk and bias instability.", "eece-5554/03-imu-allan", "eece-5554/03-imu-allan/report/LAB3_Report.pdf"),
        ("IMU + magnetometer dead reckoning", "Hard/soft-iron calibration, complementary-filter yaw fusion and dead reckoning against GPS.", "eece-5554/04-imu-magnetometer", "eece-5554/04-imu-magnetometer/report/LAB4_Report.pdf"),
        ("Calibration & photomosaicing", "Camera intrinsics plus SIFT/ORB matching and homography mosaics.", "eece-5554/05-photomosaicing", "eece-5554/05-photomosaicing/report/LAB5_Notebook.pdf"),
    ]),
    ("EECE 5550", "Mobile Robotics", "Spring 2025", [
        ("Kinematics & control", "Differential-drive and Ackermann kinematics, velocity control and trajectory tracking.", "eece-5550/01-kinematics", "eece-5550/01-kinematics/EECE5550_HW1.ipynb"),
        ("Local planning", "Sampling-based and gradient-based local planners for collision-free navigation.", "eece-5550/02-local-planning", "eece-5550/02-local-planning/EECE5550_HW2.ipynb"),
        ("Sensing & coordinate frames", "Sensor models and SE(3) frame transformations.", "eece-5550/03-coord-frames", "eece-5550/03-coord-frames/EECE5550_HW3.ipynb"),
        ("Mapping & MCL", "Occupancy-grid mapping and Monte Carlo localization with motion and measurement models.", "eece-5550/04-mapping-mcl", "eece-5550/04-mapping-mcl/EECE5550_HW4.ipynb"),
        ("Pose-graph SLAM", "Odometry front end, loop-closure detection and back-end graph optimization.", "eece-5550/05-slam", "eece-5550/05-slam/EECE5550_HW5.ipynb"),
    ]),
    ("ME 5374", "Neuromechanical Simulation of Human Movement", "Fall 2025", [
        ("bSLIP running model", "Simscape Multibody spring-loaded inverted pendulum runner with return-map stability analysis.", "me-5374/01-bslip", "me-5374/01-bslip/HM%20Simulations%20HW1%20Report.pdf"),
        ("Muscle-driven walker", "Muscle-driven walking model tuned with CMA-ES across crouch and high-step gaits.", "me-5374/02-muscle-walker", "me-5374/02-muscle-walker/.HM%20Simulations%20HW2%20Report.pdf"),
    ]),
    ("CS 6983", "Human-Robot Interaction", "Fall 2025", [
        ("Gaze behaviour", "Gaze behaviour for a simulated robot on a 10 Hz control loop, with attention shifts during conversation.", "cs-6983/01-gaze-behavior", "cs-6983/01-gaze-behavior/Homework%201.pdf"),
    ]),
]
ARCHIVE = GH + "coursework-archive/"

SKILLS = [
    ("Languages", ["C++17", "C", "Python", "MATLAB", "Rust", "TypeScript", "SQL", "Structured Text (IEC 61131-3)", "SystemVerilog", "Bash"]),
    ("Robotics", ["ROS 2", "MoveIt 2", "ros2_control", "Gazebo", "PX4 SITL", "MuJoCo / MJX", "BehaviorTree.CPP", "GTSAM", "RTAB-Map", "OpenSim"]),
    ("Controls & estimation", ["PID", "State-space / pole placement", "LQR", "MPC (OSQP)", "EKF / UKF", "System identification", "FOC / SVPWM", "Simulink / Stateflow", "Embedded Coder"]),
    ("Embedded", ["Zephyr RTOS", "STM32", "CAN / J1939", "UDS over ISO-TP", "Buildroot", "U-Boot", "Device Tree", "Linux kernel drivers", "QEMU", "Arduino / ESP32"]),
    ("Perception & ML", ["PyTorch", "OpenCV", "YOLOv8", "PointPillars", "ONNX Runtime", "TensorRT", "CUDA", "Multi-object tracking", "PPO / SAC / TD3"]),
    ("Test & tooling", ["pytest", "GoogleTest", "HIL / SIL", "SCPI / PyVISA", "GitHub Actions CI", "Docker", "CMake / Bazel", "SPC / Weibull / FMEA", "Git", "Linux"]),
    ("Hardware & lab", ["KiCad schematic + layout", "Oscilloscope / DMM / logic analyzer", "Soldering & crimping", "Siemens PLC (lab)", "Control-panel wiring (lab)", "Jetson Orin NX", "Intel RealSense", "SolidWorks", "AutoCAD"]),
]


def card(p):
    areas = " ".join(p["areas"])
    feat = " data-featured" if p.get("featured") else ""
    kind = p["kind"]
    thumb = ""
    if p.get("img_src") and not p.get("image"):
        p["image"] = f"images/p/{p['repo']}.webp"
    if not p.get("image") and not p.get("img_src"):
        first = dict(AREAS)[p["areas"][0]]
        thumb = (f'<div class="thumb gen" aria-hidden="true"><span class="gen-k">{e(first)}</span>'
                 f'<span class="gen-r">$ git clone polagoni-m/<b>{e(p["repo"])}</b></span></div>')
    if p.get("image"):
        cls = "thumb contain" if p.get("contain") else "thumb"
        thumb = (f'<div class="{cls}"><img src="{e(p["image"])}" alt="{e(p.get("alt", p["title"]))}" '
                 f'loading="lazy" decoding="async" width="640" height="360"></div>')
    metrics = "".join(f'<div><b>{e(m[1])}</b><span>{e(m[0])}</span></div>' for m in p["metrics"][:3])
    tags = "".join(f"<li>{e(t)}</li>" for t in p["tags"][:6])
    chips = f'<span class="chip kind">{e(kind)}</span>'
    if p.get("env"):
        chips += f'<span class="chip">{e(p["env"])}</span>'
    links = f'<a href="{GH}{e(p["repo"])}" target="_blank" rel="noopener">{ICON["code"]}Code</a>'
    if p.get("report"):
        links += f'<a href="{e(p["report"])}" target="_blank" rel="noopener">{ICON["doc"]}Report</a>'
    by = f'<p class="mono" style="font-size:12.5px;margin:-4px 0 12px;color:var(--faint)">{e(p["team"])}</p>' if p.get("team") else ""
    return f'''
      <article class="card reveal" data-areas="{areas}"{feat}>
        {thumb}
        <div class="body">
          <div class="meta">{chips}</div>
          <h3>{e(p["title"])}</h3>{by}
          <p>{e(p["summary"])}</p>
          <div class="metrics">{metrics}</div>
          <ul class="tags">{tags}</ul>
          <div class="links">{links}</div>
        </div>
      </article>'''


def build():
    projects = DATA["projects"]
    n_public = len(projects)
    n_repos = n_public + 1  # + coursework-archive
    n_port = sum(1 for p in projects if p["kind"].startswith("Independent"))
    counts = {k: sum(1 for p in projects if k in p["areas"]) for k, _ in AREAS}
    for k, *_ in TILES:
        counts[k] = sum(1 for p in projects if set(k.split()) & set(p["areas"]))
    n_feat = sum(1 for p in projects if p.get("featured"))

    tiles = "".join(f'''
        <button class="area reveal" type="button" data-goto-filter="{k}" aria-label="{e(t)}: show {counts[k]} projects">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{svg}</svg>
          <h3>{e(t)}</h3><p>{e(d)}</p>
          <span class="count"><b>{counts[k]}</b> projects &rarr;</span>
        </button>''' for k, t, d, svg in TILES)

    filters = f'<button type="button" data-filter="all" aria-pressed="true">All<sup>{n_public}</sup></button>' + "".join(
        f'<button type="button" data-filter="{k}" aria-pressed="false">{e(l)}<sup>{counts[k]}</sup></button>'
        for k, l in AREAS if counts[k])

    cards = "".join(card(p) for p in projects)

    courses = "".join(f'''
        <details class="course">
          <summary><span class="code">{e(c)}</span><span class="t">{e(t)}</span><span class="s">{e(term)} &middot; {len(items)}</span></summary>
          <ul>{"".join(f'<li><b>{e(a)}</b><span>{e(d)}</span><div style="margin-top:8px"><a href="{ARCHIVE}tree/main/{cu}" target="_blank" rel="noopener">Code &#8599;</a><a href="{ARCHIVE}blob/main/{ru}" target="_blank" rel="noopener">Report &#8599;</a></div></li>' for a, d, cu, ru in items)}</ul>
        </details>''' for c, t, term, items in COURSES)

    skills = "".join(f'''
        <div class="skill reveal"><h3><span>0{i+1}</span>{e(g)}</h3><ul>{"".join(f"<li>{e(s)}</li>" for s in items)}</ul></div>'''
                     for i, (g, items) in enumerate(SKILLS))

    tpl = (SRC / "template.html").read_text(encoding="utf-8")
    out = (tpl.replace("{{TILES}}", tiles).replace("{{FILTERS}}", filters).replace("{{CARDS}}", cards)
              .replace("{{COURSES}}", courses).replace("{{SKILLS}}", skills)
              .replace("{{N_PUBLIC}}", str(n_public)).replace("{{N_REPOS}}", str(n_repos)).replace("{{N_PORT}}", str(n_port))
              .replace("{{N_FEAT}}", str(n_feat)))
    for name in ("css", "js"):
        h = hashlib.sha1((ROOT / "assets" / f"site.{name}").read_bytes()).hexdigest()[:8]
        out = out.replace("{{V_%s}}" % name.upper(), h)
    for k, v in ICON.items():
        out = out.replace("{{ICON_%s}}" % k.upper(), v)
    assert "{{" not in out, out[out.index("{{"):out.index("{{") + 40]
    (ROOT / "index.html").write_text(out, encoding="utf-8", newline="\n")
    print(f"index.html: {len(out)//1024} KB, {n_public} projects ({n_port} portfolio), {n_feat} featured")


if __name__ == "__main__":
    build()
