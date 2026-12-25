"""Role links: mayankpolagoni.space/?focus=<role>. Each changes the headline text, which demo leads and the project order.
"swap" puts a project card's clip in the reel and moves the demo it replaces to the cards. Every project stays on the page. The plain address and unknown values keep the standard page."""


def S(t):
    return f"<strong>{t}</strong>"


MS = f"{S('MS Robotics, Northeastern &rsquo;26')}. "

FOCUS = {
    "controls": {
        "lede": MS + f"I design controllers and measure how well they hold: {S('MPC and state feedback')}, {S('EKF/UKF estimation')}, system identification and {S('motor control')}, from MATLAB/Simulink to C and C++.",
        "panel": "<b>controls</b> &middot; estimation &middot; motor control &middot; firmware",
        "reel": ["px4-offboard-autonomy", "humanoid-wbc-rl"],
        "cards": ["vehicle-state-estimation-sysid", "motor-controller-firmware", "ev-inverter-power-stage", "maglev-control", "gp-mppi-navigation"]},
    "embedded": {
        "lede": MS + f"I write firmware and test it until it holds: {S('Zephyr RTOS in C')}, {S('CAN')}, current and speed loops and fault handling, with hands-on work on {S('STM32, ESP32, Arduino and Raspberry Pi Pico')} boards.",
        "panel": "<b>embedded</b> &middot; firmware &middot; motor control &middot; test",
        "swap": ["motor-controller-firmware", "surgical-instrument-pose"],
        "reel": ["motor-controller-firmware", "cobra-rtab-slam", "px4-offboard-autonomy", "industrial-cell-it"],
        "cards": ["dc-motor-driver", "hil-test-framework", "ev-inverter-power-stage", "smallsat-eps-sim"]},
    "perception": {
        "lede": MS + f"I build perception that runs fast and gets measured: {S('LiDAR-camera 3D detection')}, {S('SLAM')}, tracking and {S('TensorRT and ONNX inference')}, from KITTI drives to a real snake robot.",
        "panel": "<b>perception</b> &middot; SLAM &middot; sensor fusion &middot; inference",
        "reel": ["av-perception-pipeline", "cobra-rtab-slam", "surgical-instrument-pose", "multi-object-tracker"],
        "cards": ["lidar-mapping-localization", "ros2-moveit-pick-place", "vehicle-state-estimation-sysid", "cuda-kernels-bench", "vehicle-imu-spectral-analysis"]},
    "robotics": {
        "lede": MS + f"I connect the whole robot: {S('ROS 2')}, {S('perception')}, {S('motion planning')} and {S('control')}, from simulated arms and quadrotors to hardware bring-up on a real 11-joint snake robot.",
        "panel": "<b>robotics</b> &middot; ROS 2 &middot; planning &middot; perception &middot; controls",
        "reel": ["cobra-rtab-slam", "humanoid-wbc-rl", "px4-offboard-autonomy", "av-perception-pipeline"],
        "cards": ["ros2-moveit-pick-place", "lidar-mapping-localization", "gp-mppi-navigation", "vehicle-state-estimation-sysid", "motor-controller-firmware"]},
    "test": {
        "lede": MS + f"I build the tests that show a system works: {S('SIL and HIL frameworks')} on simulated instruments, {S('requirements-traced tests')}, fault injection and SPC, run in CI, plus hands-on time with real bench instruments.",
        "panel": "<b>test &amp; validation</b> &middot; HIL/SIL &middot; automation &middot; CI",
        "swap": ["hil-test-framework", "surgical-instrument-pose"],
        "reel": ["hil-test-framework", "px4-offboard-autonomy", "industrial-cell-it", "cobra-rtab-slam"],
        "cards": ["motor-controller-firmware", "vehicle-state-estimation-sysid", "vehicle-imu-spectral-analysis", "ros2-moveit-pick-place"]},
    "automation": {
        "lede": MS + f"I build automation from the PLC up: {S('IEC 61131-3')}, {S('OPC UA')} and {S('EtherNet/IP')} in a simulated robot cell with its own MES, plus hands-on {S('Siemens PLC programming')} and control-panel wiring in the lab.",
        "panel": "<b>automation</b> &middot; PLC &middot; robot cells &middot; test",
        "reel": ["industrial-cell-it", "cobra-rtab-slam", "warehouse-fleet-orchestrator"],
        "cards": ["grid-protection-sim", "ros2-moveit-pick-place", "hil-test-framework", "dc-motor-driver", "motor-controller-firmware"]},
    "power": {
        "lede": MS + f"I work on power and drives, on a B.Tech in Electrical &amp; Electronics: {S('SiC inverter simulation')}, {S('motor-driver PCB design')}, {S('simulated grid protection')} and satellite power systems, with losses and faults worked out.",
        "panel": "<b>power &amp; drives</b> &middot; PCB &middot; motor control &middot; protection",
        "swap": ["ev-inverter-power-stage", "surgical-instrument-pose"],
        "reel": ["ev-inverter-power-stage", "industrial-cell-it", "cobra-rtab-slam"],
        "cards": ["dc-motor-driver", "grid-protection-sim", "smallsat-eps-sim", "motor-controller-firmware"]},
    "software": {
        "lede": MS + f"I write robotics software that is fast and tested: {S('C++17')}, {S('Python')} and {S('CUDA')} for multi-robot planning, LiDAR mapping and inference, with Docker and CI around it.",
        "panel": "<b>software</b> &middot; C++ &middot; Python &middot; CUDA &middot; ROS 2",
        "reel": ["warehouse-fleet-orchestrator", "av-perception-pipeline", "surgical-instrument-pose", "industrial-cell-it"],
        "cards": ["cuda-kernels-bench", "lidar-mapping-localization", "hil-test-framework", "ros2-moveit-pick-place", "vehicle-state-estimation-sysid"]},
}
