"""Builds index.html from projects.json + media/. Run: python _src/build.py"""
import os
import hashlib
import html
import json
import pathlib
import re

import focus

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "_src"
DATA = json.loads((SRC / "projects.json").read_text(encoding="utf-8"))
GH = "https://github.com/polagoni-m/"
ARCHIVE = GH + "coursework-archive/"

e = lambda s: html.escape(str(s), quote=True)

AREAS = [
    ("controls", "Controls"), ("embedded", "Embedded"), ("perception", "Perception"),
    ("slam", "SLAM & Localization"), ("planning", "Planning"), ("learning", "Robot Learning"),
    ("manipulation", "Manipulation"), ("test", "Test & Validation"), ("automation", "Automation & PLC"),
    ("hardware", "Hardware & EE"), ("systems", "Systems & Infra"),
]
AREA_LABEL = dict(AREAS)

ICON = {
    "code": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/></svg>',
    "doc": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></svg>',
    "mail": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
    "phone": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>',
    "linkedin": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/></svg>',
    "download": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m0 0-4-4m4 4 4-4M4 21h16"/></svg>',
    "arrow": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>',
    "expand": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>',
    "play": '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
}

TILES = [
    ("controls", "Controls & estimation",
     "PID and state-space design, MPC, EKF/UKF, system identification and motor control, from MATLAB/Simulink to C.",
     '<path d="M3 17c3 0 3-10 6-10s3 10 6 10 3-6 6-6"/><path d="M3 21h18"/>'),
    ("embedded", "Embedded & firmware",
     "Zephyr RTOS firmware in C, CAN protocols, current and speed loops, fault handling, motor-driver electronics and software-in-the-loop tests.",
     '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>'),
    ("perception slam", "Perception & SLAM",
     "LiDAR-camera detection, tracking, LiDAR odometry with loop closure, and ONNX/TensorRT inference benchmarks.",
     '<circle cx="12" cy="12" r="3"/><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/>'),
    ("planning learning manipulation", "Planning & robot learning",
     "MPPI and minimum-snap trajectories, multi-agent path finding, RL locomotion and perception-driven pick-and-place.",
     '<circle cx="5" cy="19" r="2"/><circle cx="19" cy="5" r="2"/><path d="M7 19c6 0 4-7 10-7M17 5c-5 0-5 3-8 5"/>'),
    ("test", "Test, validation & HIL",
     "Requirements-traced tests, HIL/SIL benches, SCPI instrument drivers, SPC and reliability analysis, automated in CI.",
     '<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/>'),
    ("automation hardware", "Automation & electrical",
     "PLC and robot-cell automation (IEC 61131-3, OPC UA, EtherNet/IP), grid protection, motor-driver PCB design and power electronics.",
     '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'),
]

COURSES = [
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

SKILLS = [
    ("Languages", ["C++", "C", "Python", "MATLAB", "Rust", "TypeScript", "SQL", "Structured Text (IEC 61131-3)", "SystemVerilog", "Bash"]),
    ("Robotics", ["ROS 2", "MoveIt 2", "ros2_control", "Gazebo", "PX4 SITL", "MuJoCo / MJX", "BehaviorTree.CPP", "GTSAM", "RTAB-Map", "OpenSim"]),
    ("Controls & estimation", ["PID", "State-space / pole placement", "LQR", "MPC (OSQP)", "EKF / UKF", "System identification", "FOC / SVPWM", "Simulink / Stateflow", "Embedded Coder"]),
    ("Embedded", ["Zephyr RTOS", "STM32", "CAN / J1939", "UDS over ISO-TP", "Buildroot", "U-Boot", "Device Tree", "Linux kernel drivers", "QEMU", "Arduino / ESP32"]),
    ("Perception & ML", ["PyTorch", "OpenCV", "YOLOv8", "PointPillars", "ONNX Runtime", "TensorRT", "CUDA", "Multi-object tracking", "PPO / SAC / TD3"]),
    ("Test & tooling", ["pytest", "GoogleTest", "HIL / SIL", "SCPI / PyVISA", "GitHub Actions CI", "Docker", "CMake / Bazel", "SPC / Weibull / FMEA", "Git", "Linux"]),
    ("Hardware & lab", ["KiCad schematic + layout", "Oscilloscope / DMM / logic analyzer", "Soldering & crimping", "Siemens PLC (lab)", "Control-panel wiring (lab)", "Jetson Orin NX", "Intel RealSense", "SolidWorks", "AutoCAD"]),
]

MARQUEE = ["ROS 2", "Zephyr RTOS", "C++17", "PX4 SITL", "MoveIt 2", "GTSAM", "MuJoCo", "Simulink", "Embedded Coder", "Buildroot",
           "TensorRT", "CUDA", "IEC 61131-3", "Modbus TCP", "CAN / J1939", "KiCad", "pytest", "GitHub Actions", "Rust", "Gazebo"]


DROP_README = {"plc-hmi-plant-sim", "robot-telemetry-net"}  # numbered clips replace the README loop

REEL_ORDER = ["humanoid-wbc-rl", "cobra-rtab-slam", "av-perception-pipeline", "px4-offboard-autonomy", "multi-object-tracker",
              "warehouse-fleet-orchestrator", "surgical-instrument-pose", "industrial-cell-it"]


def small_poster(rel):
    """Web-sized WebP copy of a poster frame (the originals are full-size PNG/JPEG)."""
    if not rel:
        return None
    src = ROOT / rel
    if not src.exists():
        return None
    out = ROOT / "images" / "poster" / (("demo-" if "/demos/" in rel else "") + src.stem + ".webp")
    if not out.exists() or out.stat().st_mtime < src.stat().st_mtime:
        from PIL import Image
        out.parent.mkdir(parents=True, exist_ok=True)
        im = Image.open(src).convert("RGB")
        if im.width > 720:
            im = im.resize((720, round(im.height * 720 / im.width)), Image.LANCZOS)
        im.save(out, "WEBP", quality=72, method=6)
    return out.relative_to(ROOT).as_posix()


SKIP_README = {"vla-manipulation"}  # readme loop is a scored failure trial; the two successful act_v3 clips are used instead
SKIP_CLIPS = set()
ONLY_CLIPS = {"gp-mppi-navigation": {1}, "humanoid-wbc-rl": {1}, "industrial-cell-it": {1}}  # cell clip 2 is from the earlier order run  # side-by-side clip not used


def read_captions(d, repo):
    """caption.txt lines: either plain (line N = clip N) or prefixed '<repo>-readme:' / '<repo>-N:'."""
    plain, named = [], {}
    if (d / "caption.txt").exists():
        for c in (d / "caption.txt").read_text(encoding="utf-8").splitlines():
            c = c.strip()
            if not c:
                continue
            m = re.match(rf"{re.escape(repo)}-(readme|\d+):\s*(.*)", c)
            if m:
                named[m.group(1)] = m.group(2)
            else:
                plain.append(c)
    return plain, named


# short on-video labels for the new demo clips (the full captions stay in the detail view)
DEMO_LABELS = {
    "cobra-rtab-slam-2": "COBRA sidewinding past a van (top) while its SLAM map builds (below), 1.8x",
    "av-perception-pipeline-1": "PointPillars 3D boxes after LiDAR-camera late fusion, recorded KITTI drive",
    "robot-ops-console-1": "KITTI LiDAR scans with ground-truth tracklet boxes, offline re-render",
    "surgical-instrument-pose-1": "Trained model's keypoint predictions on a held-out benchtop ex-vivo video",
    "vla-manipulation-simulation-1": "MuJoCo simulation: learned ACT policy, one successful pick-and-place trial",
    "vla-manipulation-simulation-2": "MuJoCo simulation: learned ACT policy opening the drawer",
    "px4-offboard-autonomy-simulation-1": "PX4 SITL flight log replayed in a Blender render, 4x speed",
    "warehouse-fleet-orchestrator-simulation-1": "Grid-world simulation: 50 robots under the lifelong PIBT scheduler",
    "multi-object-tracker-1": "YOLOv8n detections with Kalman/Hungarian tracking · Video: OpenCV sample sequence (vtest.avi)",
    "industrial-cell-it-1": "Soft-PLC + URSim UR5e cell replayed from its logged 120-part order, 2x speed",
    "cuda-kernels-bench-1": "64 MPPI-balanced cart-poles, closed-loop test replay, reference run, 0.2x speed",
    "dc-motor-driver-1": "Exploded 3D render of the KiCad board, layer by layer",
    "ev-inverter-power-stage-1": "IPMSM under the SiC inverter's FOC speed loop, simulation in slow motion",
    "grid-protection-sim-1": "WSCC 9-bus fault cleared in 62.5 ms, replayed from the logged simulation",
    "hil-test-framework-1": "200-unit end-of-line batch replayed across 4 simulated test fixtures",
    "maglev-control-1": "Pole-placement maglev settling at the 5 cm set point (Simulink results)",
    "smallsat-eps-sim-1": "One simulated 500 km orbit: the battery carries the 35.8-min eclipse, 355x",
    "vehicle-imu-spectral-analysis-1": "Recorded city drive: vibration spectrogram tracks GPS speed, 84x",
    "vehicle-state-estimation-sysid-1": "Simulated 60 t haul truck under Stanley control with its EKF estimate, 3.2x",
    "motor-controller-firmware-1": "Zephyr firmware SIL run: speed step then load step, 10x slow motion",
}


def demo_clips(repo):
    """New real-motion demo clips in media/demos/<repo>/ (shown before the older clips)."""
    d = ROOT / "media" / "demos" / repo
    if not d.is_dir():
        return []
    lines = [l.strip() for l in (d / "caption.txt").read_text(encoding="utf-8").splitlines() if l.strip()] if (d / "caption.txt").exists() else []
    named, plain = {}, []
    for l in lines:
        head, sep, rest = l.partition(": ")
        if sep and re.fullmatch(r"[a-z0-9-]+-\d+", head):
            named[head] = rest.strip()
        else:
            plain.append(l)
    out = []
    mp4s = sorted(f for f in d.glob("*.mp4") if re.fullmatch(r"[a-z0-9-]+-\d+", f.stem))
    for i, f in enumerate(mp4s):
        cap = named.get(f.stem) or (plain[i] if i < len(plain) else "")
        if f.stat().st_size < 10_000 or not cap:
            continue
        rel = f"media/demos/{repo}/"
        poster = next((rel + x.name for x in [d / f"{f.stem}-poster.png", d / f"{f.stem}-poster.jpg"] if x.exists()), None)
        webm = d / f"{f.stem}.webm"
        out.append({"mp4": rel + f.name, "webm": rel + webm.name if webm.exists() and webm.stat().st_size > 10_000 else None,
                    "poster": small_poster(poster), "caption": cap, "label": DEMO_LABELS.get(f.stem)})
    return out


def clips_for(p):
    """Demo clips for a repo: new demos first, then the README-derived loop, then captioned clips in media/<repo>/."""
    repo, d = p["repo"], ROOT / "media" / p["repo"]
    out = demo_clips(repo)
    if not d.is_dir() or repo in SKIP_CLIPS:
        return out
    plain, named = read_captions(d, repo)
    r = d / f"{repo}-readme.mp4"
    readme_cap = named.get("readme") or ("" if repo in SKIP_README else p.get("clip_caption", ""))
    if r.exists() and repo not in DROP_README and repo not in SKIP_README and readme_cap:
        out.append({"mp4": f"media/{repo}/{repo}-readme.mp4",
                    "webm": f"media/{repo}/{repo}-readme.webm" if (d / f"{repo}-readme.webm").exists() else None,
                    "poster": small_poster(f"media/{repo}/{repo}-readme-poster.jpg"),
                    "caption": readme_cap})
    nums = sorted(int(m.group(1)) for f in d.glob(f"{repo}-*.mp4") if (m := re.fullmatch(rf"{re.escape(repo)}-(\d+)\.mp4", f.name)))
    for n in nums:
        mp4 = d / f"{repo}-{n}.mp4"
        cap = named.get(str(n)) or (plain[n - 1] if n - 1 < len(plain) else "")
        if mp4.stat().st_size < 10_000 or not cap or (repo in ONLY_CLIPS and n not in ONLY_CLIPS[repo]):  # skip partial or not-yet-captioned clips
            continue
        poster = next((f"media/{repo}/{x.name}" for x in [d / f"{repo}-{n}-poster.jpg", d / f"{repo}-{n}-poster.png"] if x.exists()), None)
        webm = d / f"{repo}-{n}.webm"
        out.append({"mp4": f"media/{repo}/{mp4.name}",
                    "webm": f"media/{repo}/{webm.name}" if webm.exists() and webm.stat().st_size > 10_000 else None,
                    "poster": small_poster(poster), "caption": cap})
    return out


def figure_for(p, has_clips):
    img = p.get("image")
    if not img and p.get("img_src"):
        img = f"images/p/{p['repo']}.webp"
    if img and has_clips and p.get("img_src", "").endswith(".gif"):
        return None  # the clip replaces the GIF
    return img


def short(c, fallback=""):
    """One-line label for overlays; the full caption is shown in the detail view."""
    if c.get("label"):
        return c["label"]
    t = re.split(r"[:(]", c.get("caption") or "", maxsplit=1)[0].strip().rstrip(",;")
    pathlike = lambda w: "{" in w or w.startswith("results/") or re.search(r"\w/\S*\.\w+$", w)
    if "_" in t or any(pathlike(w) for w in t.split()):  # label would show code-like names: drop identifiers, cut at file paths
        words = []
        for w in t.split():
            if pathlike(w):
                break
            if "_" not in w:
                words.append(w)
        while words and words[-1].lower() in ("from", "of", "the", "and", "logs", "log", "in", "on", "committed"):
            words.pop()
        t = " ".join(words).rstrip(",;")
        if len(t) < 20:  # too vague once the file name is cut: use the fallback (environment)
            t = ""
    return t if len(t) >= 12 else (fallback or t)


def video_tag(c, cls):
    srcs = []
    if c.get("webm"):
        srcs.append(((ROOT / c["webm"]).stat().st_size, f'<source data-src="{e(c["webm"])}" type="video/webm">'))
    srcs.append(((ROOT / c["mp4"]).stat().st_size, f'<source data-src="{e(c["mp4"])}" type="video/mp4">'))
    srcs = "".join(x[1] for x in sorted(srcs))  # smaller file first
    poster = f' data-poster="{e(c["poster"])}"' if c.get("poster") else ""
    ns = f'<noscript><img class="ns-poster" src="{e(c["poster"])}" alt="{e(c["caption"])}" loading="lazy"></noscript>' if c.get("poster") else ""
    return f'<video class="{cls}" muted loop playsinline preload="none"{poster} aria-label="{e(c["caption"])}">{srcs}</video>{ns}'


def media_html(p, clips, fig):
    if clips:
        note = f'<span class="clip-note">{e(p["clip_note"])}</span>' if p.get("clip_note") else ""
        return f'<div class="thumb vid">{video_tag(clips[0], "lazyvid")}{note}</div>'
    if fig:
        cls = "thumb contain" if p.get("contain") else "thumb"
        return (f'<div class="{cls}"><img src="{e(fig)}" alt="{e(p.get("alt", p["title"]))}" '
                f'loading="lazy" decoding="async" width="640" height="360"></div>')
    first = AREA_LABEL[p["areas"][0]]
    return (f'<div class="thumb gen" aria-hidden="true"><span class="gen-k">{e(first)}</span>'
            f'<span class="gen-r">$ git clone polagoni-m/<b>{e(p["repo"])}</b></span></div>')


def card(p, i):
    clips, fig = p["_clips"], p["_fig"]
    feat = " data-featured" if p.get("featured") else ""
    metrics = "".join(f'<div><b>{e(m[1])}</b><span>{e(m[0])}</span></div>' for m in p["metrics"][:3])
    tags = "".join(f"<li>{e(t)}</li>" for t in p["tags"][:6])
    chips = f'<span class="chip kind">{e(p["kind"])}</span>'
    if p.get("env"):
        chips += f'<span class="chip">{e(p["env"])}</span>'
    by = f'<p class="by">{e(p["team"])}</p>' if p.get("team") else ""
    links = f'<a href="{GH}{e(p["repo"])}" target="_blank" rel="noopener">{ICON["code"]}Code</a>'
    if p.get("report"):
        links += f'<a href="{e(p["report"])}" target="_blank" rel="noopener">{ICON["doc"]}Report</a>'
    links += f'<button type="button" class="open-detail" data-repo="{e(p["repo"])}">{ICON["expand"]}Details</button>'
    return f'''
      <article class="card" id="p-{e(p["repo"])}" data-repo="{e(p["repo"])}" data-areas="{" ".join(p["areas"])}"{feat} style="--i:{i % 3}">
        <div class="glow" aria-hidden="true"></div>
        {media_html(p, clips, fig)}
        <div class="body">
          <div class="meta">{chips}</div>
          <h3>{e(p["title"])}</h3>{by}
          <p>{e(p["summary"])}</p>
          <div class="metrics">{metrics}</div>
          <ul class="tags">{tags}</ul>
          <div class="links">{links}</div>
        </div>
      </article>'''


def reel_panel(p, n, total):
    clips, fig = p["_clips"], p["_fig"]
    if clips:
        label = short(clips[0], p.get("env", "")) + (" · " + p["clip_note"] if p.get("clip_note") else "")
        media = video_tag(clips[0], "lazyvid") + f'<figcaption>{e(label)}</figcaption>'
    elif fig:
        media = f'<img src="{e(fig)}" alt="{e(p.get("alt", p["title"]))}" loading="lazy" decoding="async"><figcaption>{e(p.get("env", ""))}</figcaption>'
    else:
        media = ""
    metrics = "".join(f'<div><b>{e(m[1])}</b><span>{e(m[0])}</span></div>' for m in p["metrics"][:3])
    return f'''
        <article class="slide" data-repo="{e(p["repo"])}">
          <figure class="slide-media{' contain' if p.get('contain') and not clips else ''}">{media}</figure>
          <div class="slide-copy">
            <span class="slide-n mono">{n:02d}</span>
            <span class="chip">{e(p.get("env", ""))}</span>
            <h3>{e(p["title"])}</h3>
            <p>{e(p["summary"])}</p>
            <div class="metrics">{metrics}</div>
            <div class="slide-links">
              <button type="button" class="btn primary open-detail magnetic" data-repo="{e(p["repo"])}">Open project {ICON["arrow"]}</button>
              <a class="btn" href="{GH}{e(p["repo"])}" target="_blank" rel="noopener">{ICON["code"]}Code</a>
            </div>
          </div>
        </article>'''


# index.html + 404.html are the published layout (A). The other layouts build into alt_versions/
# for local review only (not committed); their templates are skipped when absent.
VARIANTS = [("template.html", "index.html"), ("template_404.html", "404.html"),
            ("template_b.html", "alt_versions/version-b.html"), ("template_c.html", "alt_versions/version-c.html"),
            ("template_d.html", "alt_versions/version-d.html"),
            ("template_404_b.html", "alt_versions/404-b.html"), ("template_404_c.html", "alt_versions/404-c.html"),
            ("template_404_d.html", "alt_versions/404-d.html")]
if not os.environ.get("BUILD_ALT"):  # B/C/D are retired; set BUILD_ALT=1 to render them
    VARIANTS = VARIANTS[:2]


def extra_fragments(projects, reel_list, counts):
    """Markup used only by the alternative layouts (B blueprint, C cinematic, D HUD)."""
    feat = [p for p in projects if p.get("featured")]
    # C: full-screen scenes for the reel projects
    scenes = []
    for i, p in enumerate(reel_list):
        c = p["_clips"][0] if p["_clips"] else None
        media = video_tag(c, "lazyvid scene-vid") if c else (f'<img src="{e(p["_fig"])}" alt="{e(p.get("alt", p["title"]))}" loading="lazy">' if p["_fig"] else "")
        label = (short(c, p.get("env", "")) if c else p.get("env", "")) + (" · " + p["clip_note"] if p.get("clip_note") else "")
        metrics = "".join(f'<div><b>{e(m[1])}</b><span>{e(m[0])}</span></div>' for m in p["metrics"][:3])
        scenes.append(f'''
      <section class="scene" data-repo="{e(p["repo"])}" aria-label="{e(p["title"])}"><div class="scene-stick">
        <div class="scene-media">{media}</div>
        <div class="scene-shade" aria-hidden="true"></div>
        <div class="scene-copy wrap">
          <span class="scene-n mono">{i+1:02d}</span>
          <h3 class="scene-title">{e(p["title"])}</h3>
          <p>{e(p["summary"])}</p>
          <div class="metrics">{metrics}</div>
          <div class="scene-foot"><span class="chip">{e(label)}</span>
            <button type="button" class="btn primary open-detail" data-repo="{e(p["repo"])}">Open project {ICON["arrow"]}</button>
            <a class="btn" href="{GH}{e(p["repo"])}" target="_blank" rel="noopener">{ICON["code"]}Code</a></div>
        </div>
      </div></section>''')
    # C: hero showreel sources (first clip of each reel project)
    show = "".join(f'<div class="show" data-repo="{e(p["repo"])}" data-title="{e(p["title"])}" data-label="{e(short(p["_clips"][0], p.get("env", "")))}">'
                   f'{video_tag(p["_clips"][0], "show-vid")}</div>' for p in reel_list if p["_clips"])
    # D: HUD table rows
    rows = []
    for p in projects:
        m = p["metrics"][0]
        st = "VIDEO" if p["_clips"] else ("FIG" if p["_fig"] else "REPO")
        kind = "IND" if p["kind"].startswith("Independent") else "CRS"
        rows.append(f'''
          <tr class="card row" data-repo="{e(p["repo"])}" data-areas="{" ".join(p["areas"])}"{' data-featured' if p.get("featured") else ''} tabindex="0">
            <td class="c-id mono">{e(p["repo"])}</td><td class="c-t">{e(p["title"])}<span>{e(p.get("env", ""))}</span></td>
            <td class="c-k mono">{kind}</td><td class="c-m mono"><b>{e(m[1])}</b> {e(m[0])}</td><td class="c-s mono"><i class="st st-{st.lower()}">{st}</i></td>
          </tr>''')
    # D: readouts = verified headline numbers from featured projects
    readouts = "".join(f'''
          <button type="button" class="readout open-detail" data-repo="{e(p["repo"])}"><span class="ro-k mono">{e(p["repo"])}</span><b class="mono">{e(p["metrics"][0][1])}</b><span class="ro-l">{e(p["metrics"][0][0])}</span></button>''' for p in feat[:8])
    # B: drawing-sheet cards reuse the standard cards; feature list for the title block
    return {"SCENES": "".join(scenes), "SHOWREEL": show, "HUD_ROWS": "".join(rows), "READOUTS": readouts}


def build():
    projects = DATA["projects"]
    # only the showcased independent projects go on the site; the rest are one click away on GitHub
    if any(p.get("showcase") for p in projects):
        projects = [p for p in projects if p.get("showcase")]
    for p in projects:
        p["_clips"] = clips_for(p)
        p["_fig"] = figure_for(p, bool(p["_clips"]))
    n_cards = len(projects)
    n_repos = n_cards + 1  # + coursework-archive
    n_port = sum(1 for p in projects if p["kind"].startswith("Independent"))
    n_course = n_cards - n_port
    n_demo = sum(1 for p in projects if p["_clips"])
    counts = {k: sum(1 for p in projects if k in p["areas"]) for k, _ in AREAS}
    for k, *_ in TILES:
        counts[k] = sum(1 for p in projects if set(k.split()) & set(p["areas"]))

    by = {p["repo"]: p for p in projects}
    reel_list = [by[r] for r in REEL_ORDER if r in by and (by[r]["_clips"] or by[r]["_fig"])]
    reel = "".join(reel_panel(p, i + 1, len(reel_list)) for i, p in enumerate(reel_list))

    tiles = "".join(f'''
        <button class="area" type="button" data-filter="{k}" data-label="{e(t)}" aria-pressed="false" aria-label="{e(t)}: show these projects">
          <span class="area-n mono">0{i+1}</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{svg}</svg>
          <h3>{e(t)}</h3><p>{e(d)}</p>
          <span class="count">Show projects &darr;</span>
        </button>''' for i, (k, t, d, svg) in enumerate(TILES))

    filters = f'<button type="button" data-filter="all" aria-pressed="true">All</button>' + "".join(
        f'<button type="button" data-filter="{k}" aria-pressed="false">{e(l)}</button>'
        for k, l in AREAS if counts[k])

    cards = "".join(card(p, i) for i, p in enumerate(projects))

    detail = {p["repo"]: {
        "title": p["title"], "kind": p["kind"], "note": p.get("clip_note", ""), "team": p.get("team", ""), "env": p.get("env", ""),
        "summary": p["summary"], "metrics": p["metrics"] + p.get("more", []), "tags": p["tags"],
        "clips": p["_clips"], "figure": p["_fig"], "alt": p.get("alt", p["title"]),
        "contain": bool(p.get("contain")), "repo": GH + p["repo"], "report": p.get("report", ""),
    } for p in projects}
    detail_json = json.dumps(detail, ensure_ascii=False).replace("</", "<\\/")

    on_page = {"reel": {p["repo"] for p in reel_list}, "cards": {p["repo"] for p in projects if p.get("featured")}}
    swaps = []
    for role, f in focus.FOCUS.items():
        ok = {k: set(v) for k, v in on_page.items()}
        if "swap" in f:
            new, old = f["swap"]
            assert new in ok["cards"] and old in ok["reel"], (role, f["swap"])
            ok["reel"] = ok["reel"] - {old} | {new}
            ok["cards"] = ok["cards"] - {new} | {old}
            swaps.append(new)
        for part in ok:
            assert set(f[part]) <= ok[part], (role, part, set(f[part]) - ok[part])
    swap_slides = "".join(reel_panel(by[r], 1, len(reel_list)) for r in dict.fromkeys(swaps))
    focus_json = json.dumps(focus.FOCUS, ensure_ascii=False).replace("</", "<\\/")

    courses = "".join(f'''
        <details class="course">
          <summary><span class="code">{e(c)}</span><span class="t">{e(t)}</span><span class="s">{e(term)}</span></summary>
          <ul>{"".join(f'<li><b>{e(a)}</b><span>{e(d)}</span><div class="cl"><a href="{ARCHIVE}tree/main/{cu}" target="_blank" rel="noopener">Code &#8599;</a><a href="{ARCHIVE}blob/main/{ru}" target="_blank" rel="noopener">Report &#8599;</a></div></li>' for a, d, cu, ru in items)}</ul>
        </details>''' for c, t, term, items in COURSES)

    skills = "".join(f'''
        <div class="skill"><h3><span>0{i+1}</span>{e(g)}</h3><ul>{"".join(f"<li>{e(s)}</li>" for s in items)}</ul></div>'''
                     for i, (g, items) in enumerate(SKILLS))

    marquee = "".join(f"<span>{e(m)}</span><i>&#9670;</i>" for m in MARQUEE)

    rep = {
        "TILES": tiles, "FILTERS": filters, "CARDS": cards, "COURSES": courses, "SKILLS": skills,
        "REEL": reel, "FOCUS_JSON": focus_json, "SWAP_SLIDES": swap_slides, "MARQUEE": marquee, "DETAIL_JSON": detail_json,
        "N_PUBLIC": str(n_cards), "N_REPOS": str(n_repos), "N_PORT": str(n_port), "N_COURSE": str(n_course),
        "N_DEMO": str(n_demo), "N_REEL": str(len(reel_list)),
    }
    rep.update(extra_fragments(projects, reel_list, counts))
    for tname, oname in VARIANTS:
        tp = SRC / tname
        if not tp.exists():
            continue
        out = tp.read_text(encoding="utf-8")
        out = re.sub(r"\{\{> (\w+)\}\}", lambda m: (SRC / "partials" / f"{m[1]}.html").read_text(encoding="utf-8"), out)
        for k, v in rep.items():
            out = out.replace("{{%s}}" % k, v)
        out = out.replace("{{OG_IMG}}", {"version-b.html": "og-b.png", "version-c.html": "og-c.png", "version-d.html": "og-d.png"}.get(oname.split("/")[-1], "og-a.png"))
        for f in sorted((ROOT / "assets").glob("*.*")):
            if f.suffix in (".css", ".js"):
                out = out.replace("{{V_%s}}" % f.name.replace(".", "_").replace("-", "_").upper(), hashlib.sha1(f.read_bytes()).hexdigest()[:8])
        for k, v in ICON.items():
            out = out.replace("{{ICON_%s}}" % k.upper(), v)
        base = oname.split("/")[-1]
        if base.startswith("404"):  # served at any depth: make site paths absolute
            for a in ('href="assets/', 'src="assets/', 'url(assets/', 'href="images/'):
                out = out.replace(a, a.replace('"', '"/').replace("(", "(/"))
        elif "/" in oname:  # alt layout one folder down: point site paths up a level
            out = re.sub(r'(["\'(])(assets|images|media|reports)/', r"\1../\2/", out)
            out = out.replace('"resume.pdf', '"../resume.pdf')
        assert "{{" not in out, (tname, out[out.index("{{"):out.index("{{") + 40])
        (ROOT / oname).parent.mkdir(exist_ok=True)
        (ROOT / oname).write_text(out, encoding="utf-8", newline="\n")
        print(f"{oname}: {len(out)//1024} KB")
    print(f"{n_cards} cards ({n_port} independent, {n_course} course), {n_demo} with demo clips, reel {len(reel_list)}")


if __name__ == "__main__":
    build()
