export interface PointLoad {
  id: string;
  x: number;
  magnitude: number; // Positive is DOWNWARDS by convention, but we'll stick to user's P=upwards if desired
}

export interface DistributedLoad {
  id: string;
  startX: number;
  endX: number;
  qStart: number;
  qEnd: number; // Trapezoidal support
}

export interface MomentLoad {
  id: string;
  x: number;
  magnitude: number; // Clockwise positive
}

export interface BeamInputs {
  L: number;
  pointLoads: PointLoad[];
  distLoads: DistributedLoad[];
  momentLoads: MomentLoad[];
  dx: number;
}

export interface BeamResult {
  Va: number;
  Vb: number;
  points: BeamPoint[];
  verification: {
    sumFy: number;
    sumMa: number;
  };
}

export interface BeamPoint {
  x: number;
  shear: number;
  moment: number;
}

export function calculateBeam(inputs: BeamInputs): BeamResult {
  const { L, pointLoads, distLoads, momentLoads, dx } = inputs;

  // Sign convention note: 
  // Forces: Downwards positive for q and P in calculation, but let's see. 
  // User's previous P was UPWARDS.
  // We'll treat PointLoad.magnitude as FORCE (Downwards positive). 
  // If user wants upwards, they enter negative.
  
  // Sum of Moments about A (x=0) = 0
  // Vb * L - Sum(P_i * x_i) - Sum(Integral(q(x) * x dx)) + Sum(M_j) = 0
  // Vb = (Sum(P_i * x_i) + Sum(MomentOfDistLoads) - Sum(M_j)) / L

  let totalMomentA = 0;
  let totalVerticalForce = 0;

  pointLoads.forEach(p => {
    totalMomentA += p.magnitude * p.x;
    totalVerticalForce += p.magnitude;
  });

  distLoads.forEach(d => {
    const span = d.endX - d.startX;
    if (span <= 0) return;
    
    // Resultant of trapezoidal load
    const F = ((d.qStart + d.qEnd) / 2) * span;
    // Centroid from startX
    const distToCentroid = (span / 3) * ((d.qStart + 2 * d.qEnd) / (d.qStart + d.qEnd));
    const centroidX = d.startX + distToCentroid;
    
    totalMomentA += F * centroidX;
    totalVerticalForce += F;
  });

  momentLoads.forEach(m => {
    // A concentrated moment at x contributes directly to the moment equilibrium
    // Clockwise moment at x increases MomentA? No, depends on convention.
    // Sum M_A = 0 -> Vb*L - ... + M = 0 -> Vb = (... - M)/L
    totalMomentA -= m.magnitude; 
  });

  const Vb = totalMomentA / L;
  const Va = totalVerticalForce - Vb;

  const points: BeamPoint[] = [];

  for (let x = 0; x <= L + 0.000001; x += dx) {
    const currentX = Math.min(x, L);
    let shear = Va;
    let moment = Va * currentX;

    // Point loads
    pointLoads.forEach(p => {
      if (currentX >= p.x) {
        shear -= p.magnitude;
        moment -= p.magnitude * (currentX - p.x);
      }
    });

    // Distributed loads
    distLoads.forEach(d => {
      if (currentX > d.startX) {
        const x_active = Math.min(currentX, d.endX) - d.startX;
        if (x_active > 0) {
          const span = d.endX - d.startX;
          // q at currentX (or endX if past)
          const q_at_x = d.qStart + (d.qEnd - d.qStart) * (Math.min(currentX, d.endX) - d.startX) / span;
          
          // Resultant of the part of load before currentX
          const F_active = ((d.qStart + q_at_x) / 2) * x_active;
          const distToCentroid = (x_active / 3) * ((d.qStart + 2 * q_at_x) / (d.qStart + q_at_x));
          
          shear -= F_active;
          moment -= F_active * (currentX - (d.startX + distToCentroid));

          // If currentX is past endX, the remaining part of moment
          if (currentX > d.endX) {
            // Already handled by F_active and centroid being relative to currentX
          }
        }
      }
    });

    // Moments
    momentLoads.forEach(m => {
      if (currentX >= m.x) {
        moment += m.magnitude;
      }
    });

    points.push({
      x: Number(currentX.toFixed(4)),
      shear: Number(shear.toFixed(4)),
      moment: Number(moment.toFixed(4)),
    });
    
    if (x >= L) break;
  }

  return {
    Va,
    Vb,
    points,
    verification: {
      sumFy: Va + Vb - totalVerticalForce,
      sumMa: Vb * L - totalMomentA
    }
  };
}

export const pythonCode = (inputs: BeamInputs) => `
import matplotlib.pyplot as plt
import numpy as np

def calculate_beam(L, point_loads, dist_loads, moment_loads, dx):
    # Reactions calculation
    total_moment_a = 0
    total_vertical_force = 0
    
    for p in point_loads:
        total_moment_a += p['mag'] * p['x']
        total_vertical_force += p['mag']
        
    for d in dist_loads:
        span = d['end'] - d['start']
        F = ((d['q1'] + d['q2']) / 2) * span
        centroid_x = d['start'] + (span / 3) * ((d['q1'] + 2 * d['q2']) / (d['q1'] + d['q2']))
        total_moment_a += F * centroid_x
        total_vertical_force += F
        
    for m in moment_loads:
        total_moment_a -= m['mag']
        
    Vb = total_moment_a / L
    Va = total_vertical_force - Vb
    
    x_coords = np.arange(0, L + dx, dx)
    if x_coords[-1] < L: x_coords = np.append(x_coords, L)
    
    shear = []
    moment = []
    
    for x in x_coords:
        v = Va
        m_calc = Va * x
        
        for p in point_loads:
            if x >= p['x']:
                v -= p['mag']
                m_calc -= p['mag'] * (x - p['x'])
                
        for d in dist_loads:
            if x > d['start']:
                x_active = min(x, d['end']) - d['start']
                span = d['end'] - d['start']
                q_at_x = d['q1'] + (d['q2'] - d['q1']) * x_active / span
                f_active = ((d['q1'] + q_at_x) / 2) * x_active
                centroid_dist = (x_active / 3) * ((d['q1'] + 2 * q_at_x) / (d['q1'] + q_at_x))
                v -= f_active
                m_calc -= f_active * (x - (d['start'] + centroid_dist))
                
        for m in moment_loads:
            if x >= m['x']:
                m_calc += m['mag']
                
        shear.append(v)
        moment.append(m_calc)
        
    return x_coords, shear, moment, Va, Vb

# Config
L = ${inputs.L}
dx = ${inputs.dx}
pts = [${inputs.pointLoads.map(p => `{'x': ${p.x}, 'mag': ${p.magnitude}}`).join(', ')}]
dst = [${inputs.distLoads.map(d => `{'start': ${d.startX}, 'end': ${d.endX}, 'q1': ${d.qStart}, 'q2': ${d.qEnd}}`).join(', ')}]
mom = [${inputs.momentLoads.map(m => `{'x': ${m.x}, 'mag': ${m.magnitude}}`).join(', ')}]

x, s, m, Va, Vb = calculate_beam(L, pts, dst, mom, dx)

plt.figure(figsize=(10, 8))
plt.subplot(211)
plt.plot(x, s, color='blue', label='Shear (kN)')
plt.fill_between(x, s, alpha=0.1)
plt.axhline(0, color='black', lw=1)
plt.legend()

plt.subplot(212)
plt.plot(x, m, color='red', label='Moment (kNm)')
plt.fill_between(x, m, alpha=0.1)
plt.axhline(0, color='black', lw=1)
plt.gca().invert_yaxis()
plt.legend()
plt.show()
`;

export const csharpCode = (inputs: BeamInputs) => `
using System;
using System.Collections.Generic;
using System.Linq;

class Program {
    static void Main() {
        double L = ${inputs.L};
        double dx = ${inputs.dx};
        
        var points = new[] { ${inputs.pointLoads.length > 0 ? inputs.pointLoads.map(p => `new { x = ${p.x}, mag = ${p.magnitude} }`).join(', ') : 'new { x = 0.0, mag = 0.0 }'} };
        var dists = new[] { ${inputs.distLoads.length > 0 ? inputs.distLoads.map(d => `new { s = ${d.startX}, e = ${d.endX}, q1 = ${d.qStart}, q2 = ${d.qEnd} }`).join(', ') : 'new { s = 0.0, e = 0.0, q1 = 0.0, q2 = 0.0 }'} };
        var moments = new[] { ${inputs.momentLoads.length > 0 ? inputs.momentLoads.map(m => `new { x = ${m.x}, mag = ${m.magnitude} }`).join(', ') : 'new { x = 0.0, mag = 0.0 }'} };

        double totalMa = 0, totalFy = 0;
        foreach(var p in points) { totalMa += p.mag * p.x; totalFy += p.mag; }
        foreach(var d in dists) {
            double span = d.e - d.s;
            if (span <= 0) continue;
            double f = (d.q1 + d.q2) / 2 * span;
            double cx = d.s + (span/3) * (d.q1 + 2*d.q2)/(d.q1 + d.q2);
            totalMa += f * cx; totalFy += f;
        }
        foreach(var m in moments) totalMa -= m.mag;

        double Vb = totalMa / L;
        double Va = totalFy - Vb;

        Console.WriteLine($"Va: {Va:F3}, Vb: {Vb:F3}");
        Console.WriteLine("x\\tShear\\tMoment");
        
        for (double x = 0; x <= L + 0.0001; x += dx) {
            double currentX = Math.Min(x, L);
            double v = Va;
            double m_calc = Va * currentX;

            foreach(var p in points) {
                if (currentX >= p.x) { v -= p.mag; m_calc -= p.mag * (currentX - p.x); }
            }
            foreach(var d in dists) {
                if (currentX > d.s) {
                    double x_act = Math.Min(currentX, d.e) - d.s;
                    double q_x = d.q1 + (d.q2-d.q1) * x_act / (d.e - d.s);
                    double f_act = (d.q1+q_x)/2 * x_act;
                    double c_dist = (x_act/3) * (d.q1+2*q_x)/(d.q1+q_x);
                    v -= f_act; m_calc -= f_act * (currentX - (d.s + c_dist));
                }
            }
            foreach(var m in moments) { if (currentX >= m.x) m_calc += m.mag; }

            Console.WriteLine($"{currentX:F2}\\t{v:F3}\\t{m_calc:F3}");
            if (x >= L) break;
        }
    }
}
`;

export const javaCode = (inputs: BeamInputs) => `
import java.util.*;

public class Main {
    static class PointLoad { double x, mag; PointLoad(double x, double mag) { this.x=x; this.mag=mag; } }
    static class DistLoad { double s, e, q1, q2; DistLoad(double s, double e, double q1, double q2) { this.s=s; this.e=e; this.q1=q1; this.q2=q2; } }
    static class MomentLoad { double x, mag; MomentLoad(double x, double mag) { this.x=x; this.mag=mag; } }

    public static void main(String[] args) {
        double L = ${inputs.L};
        double dx = ${inputs.dx};
        
        List<PointLoad> points = Arrays.asList(${inputs.pointLoads.length > 0 ? inputs.pointLoads.map(p => `new PointLoad(${p.x}, ${p.magnitude})`).join(', ') : 'new PointLoad(0,0)'});
        List<DistLoad> dists = Arrays.asList(${inputs.distLoads.length > 0 ? inputs.distLoads.map(d => `new DistLoad(${d.startX}, ${d.endX}, ${d.qStart}, ${d.qEnd})`).join(', ') : 'new DistLoad(0,0,0,0)'});
        List<MomentLoad> moments = Arrays.asList(${inputs.momentLoads.length > 0 ? inputs.momentLoads.map(m => `new MomentLoad(${m.x}, ${m.magnitude})`).join(', ') : 'new MomentLoad(0,0)'});

        double totalMa = 0, totalFy = 0;
        for(PointLoad p : points) { totalMa += p.mag * p.x; totalFy += p.mag; }
        for(DistLoad d : dists) {
            double span = d.e - d.s; if(span <= 0) continue;
            double f = (d.q1+d.q2)/2 * span;
            double cx = d.s + (span/3)*(d.q1 + 2*d.q2)/(d.q1+d.q2);
            totalMa += f * cx; totalFy += f;
        }
        for(MomentLoad m : moments) totalMa -= m.mag;

        double Vb = totalMa / L;
        double Va = totalFy - Vb;

        System.out.printf("Va: %.3f, Vb: %.3f\\n", Va, Vb);
        for(double x = 0; x <= L + 0.0001; x += dx) {
            double curX = Math.min(x, L);
            double v = Va, m_calc = Va * curX;
            for(PointLoad p : points) if(curX >= p.x) { v -= p.mag; m_calc -= p.mag * (curX - p.x); }
            for(DistLoad d : dists) if(curX > d.s) {
                double x_a = Math.min(curX, d.e) - d.s;
                double q_x = d.q1 + (d.q2-d.q1) * x_a / (d.e-d.s);
                double f_a = (d.q1+q_x)/2 * x_a;
                double c_d = (x_a/3)*(d.q1+2*q_x)/(d.q1+q_x);
                v -= f_a; m_calc -= f_a * (curX - (d.s + c_d));
            }
            for(MomentLoad m : moments) if(curX >= m.x) m_calc += m.mag;
            System.out.printf("%.2f\\t%.3f\\t%.3f\\n", curX, v, m_calc);
            if(x >= L) break;
        }
    }
}
`;
