"""Writes the simulated example voltammograms used by the example notes in lab-notebook/Data.

Ferrocene: reversible one-electron couple, explicit finite-difference diffusion with a
Nernstian boundary (equal diffusion coefficients), plus double-layer charging and a little
noise. Blank: charging current only. These are illustrations, not measurements; the files
and the notes that plot them say so.

    python notebook-plugin/scripts/make_example_cv.py
"""
import math
import random
from pathlib import Path

F = 96485.33212
R = 8.314462618
T = 298.15
f = F / (R * T)

A = 0.0707  # cm2, 3 mm glassy carbon
D = 2.4e-5  # cm2/s, ferrocene in MeCN
C = 1.0e-6  # mol/cm3 = 1 mM
E0 = 0.090  # V vs Ag/AgNO3 (0.01 M), typical for Fc+/Fc in MeCN
CDL = 20e-6  # F/cm2
V = 0.100  # V/s
E_START, E_HIGH = -0.300, 0.500
STEP = 0.001  # V

random.seed(7)
out_dir = Path(__file__).resolve().parents[2] / "lab-notebook" / "Data"


def sweep():
    potentials = []
    n = round((E_HIGH - E_START) / STEP)
    for k in range(n + 1):
        potentials.append((E_START + k * STEP, +1))
    for k in range(1, n + 1):
        potentials.append((E_HIGH - k * STEP, -1))
    return potentials


def simulate():
    dt = STEP / V
    lam = 0.45
    dx = math.sqrt(D * dt / lam)
    total_t = dt * len(sweep())
    nx = int(6 * math.sqrt(D * total_t) / dx) + 2
    red = [C] * nx  # ferrocene (reduced form), bulk everywhere
    rows = []
    for e, direction in sweep():
        # surface: Nernst, C_ox/C_red = exp(f(E-E0)), C_ox + C_red = C
        ratio = math.exp(f * (e - E0))
        red[0] = C / (1 + ratio)
        new = red[:]
        for k in range(1, nx - 1):
            new[k] = red[k] + lam * (red[k + 1] - 2 * red[k] + red[k - 1])
        new[-1] = C
        red = new
        i_far = F * A * D * (red[1] - red[0]) / dx  # oxidation of ferrocene: anodic, positive
        i_cap = direction * CDL * A * V
        rows.append((e, i_far + i_cap + random.gauss(0, 4e-9)))
    return rows


def blank():
    return [(e, d * CDL * A * V * (1 + 0.15 * e) + random.gauss(0, 4e-9)) for e, d in sweep()]


def write(name, rows, what):
    path = out_dir / name
    lines = [
        f"# SIMULATED EXAMPLE DATA, not a measurement ({what})",
        "# made by notebook-plugin/scripts/make_example_cv.py; 100 mV/s, 3 mm GC, 0.1 M [nBu4N][PF6] in MeCN",
        "Potential/V, Current/A",
    ]
    lines += [f"{e:.3f}, {i:.4e}" for e, i in rows]
    path.write_text("\n".join(lines) + "\n")
    print(path, len(rows))


if __name__ == "__main__":
    out_dir.mkdir(parents=True, exist_ok=True)
    write("EX-002 ferrocene (simulated).csv", simulate(), "1 mM ferrocene, reversible 1 e- couple")
    write("EX-002 blank (simulated).csv", blank(), "electrolyte only, charging current")
