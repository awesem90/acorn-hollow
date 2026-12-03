// Sprite sheet slicer: finds sprites on a transparent sheet, removes soft shadows,
// labels and glow, downsamples to true pixel art and packs a clean sheet + JSON.
// Used by tools/slice-sprites.ps1 (compiled on the fly with Add-Type, no SDK needed).
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text;

public class Comp { public int Id, X0, Y0, X1, Y1, Area;public int W { get { return X1 - X0 + 1; } } public int H { get { return Y1 - Y0 + 1; } } }

public static class SpriteSlicer
{
    static int W, H;
    static byte[] px; // BGRA

    public static void Load(string path)
    {
        using (var bmp = new Bitmap(path))
        {
            W = bmp.Width; H = bmp.Height;
            var data = bmp.LockBits(new Rectangle(0, 0, W, H), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
            px = new byte[W * H * 4];
            Marshal.Copy(data.Scan0, px, 0, px.Length);
            bmp.UnlockBits(data);
        }
    }

    static int A(int x, int y) { return px[(y * W + x) * 4 + 3]; }
    static void RGB(int x, int y, out int r, out int g, out int b) { int i = (y * W + x) * 4; b = px[i]; g = px[i + 1]; r = px[i + 2]; }

    // Opaque, and not a greyish label/glow pixel or the dark-blue drop shadow.
    public static bool Solid(int x, int y, int alphaMin)
    {
        if (A(x, y) < alphaMin) return false;
        int r, g, b; RGB(x, y, out r, out g, out b);
        int mx = Math.Max(r, Math.Max(g, b)), mn = Math.Min(r, Math.Min(g, b));
        if (mx > 170 && mx - mn < 22) return false;      // white/grey label text
        if (b > r + 8 && mx < 110) return false;           // bluish shadow
        return true;
    }

    static int[] labels; // component id per pixel (0 = none)

    public static List<Comp> Components(int alphaMin, int minArea)
    {
        var seen = new bool[W * H];
        labels = new int[W * H];
        int nextId = 1;
        var list = new List<Comp>();
        var stack = new Stack<int>();
        for (int y = 0; y < H; y++)
            for (int x = 0; x < W; x++)
            {
                int idx = y * W + x;
                if (seen[idx] || !Solid(x, y, alphaMin)) continue;
                var c = new Comp { Id = nextId++, X0 = x, X1 = x, Y0 = y, Y1 = y };
                seen[idx] = true; stack.Push(idx);
                while (stack.Count > 0)
                {
                    int i = stack.Pop(); int cx = i % W, cy = i / W; c.Area++; labels[i] = c.Id;
                    if (cx < c.X0) c.X0 = cx; if (cx > c.X1) c.X1 = cx; if (cy < c.Y0) c.Y0 = cy; if (cy > c.Y1) c.Y1 = cy;
                    for (int d = 0; d < 4; d++)
                    {
                        int nx = cx + (d == 0 ? 1 : d == 1 ? -1 : 0), ny = cy + (d == 2 ? 1 : d == 3 ? -1 : 0);
                        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
                        int ni = ny * W + nx;
                        if (seen[ni] || !Solid(nx, ny, alphaMin)) continue;
                        seen[ni] = true; stack.Push(ni);
                    }
                }
                if (c.Area >= minArea) list.Add(c);
            }
        return list;
    }

    // Histogram of horizontal run lengths of (roughly) constant colour, to estimate the art's pixel size.
    public static string RunHistogram(Comp c, int alphaMin)
    {
        var hist = new int[40];
        for (int y = c.Y0; y <= c.Y1; y++)
        {
            int run = 0; int pr = -1, pg = -1, pb = -1;
            for (int x = c.X0; x <= c.X1 + 1; x++)
            {
                int r = -999, g = -999, b = -999;
                bool on = x <= c.X1 && Solid(x, y, alphaMin);
                if (on) RGB(x, y, out r, out g, out b);
                bool same = on && pr >= 0 && Math.Abs(r - pr) + Math.Abs(g - pg) + Math.Abs(b - pb) < 40;
                if (same) run++;
                else { if (run > 0 && run < 40) hist[run]++; run = on ? 1 : 0; }
                pr = on ? r : -1; pg = g; pb = b;
            }
        }
        var sb = new StringBuilder();
        for (int i = 1; i < 25; i++) sb.Append(i + ":" + hist[i] + " ");
        return sb.ToString();
    }

    // Downsample a source rectangle to pixel art. Each output pixel = most common
    // quantised colour of the solid source pixels in its block (dark outline wins ties).
    public static int[] Downsample(int sx, int sy, int outW, int outH, double f, int alphaMin, int[] allowedIds)
    {
        var allowed = new HashSet<int>(allowedIds);
        var res = new int[outW * outH];
        for (int oy = 0; oy < outH; oy++)
            for (int ox = 0; ox < outW; ox++)
            {
                int x0 = (int)Math.Round(sx + ox * f), y0 = (int)Math.Round(sy + oy * f);
                int x1 = (int)Math.Round(sx + (ox + 1) * f), y1 = (int)Math.Round(sy + (oy + 1) * f);
                // sample the central part of the block to avoid bleeding between art pixels
                int mxm = Math.Max(0, (x1 - x0) / 5), mym = Math.Max(0, (y1 - y0) / 5);
                var counts = new Dictionary<int, int>(); var sums = new Dictionary<int, int[]>();
                int solid = 0, total = 0;
                for (int y = y0 + mym; y < y1 - mym; y++)
                    for (int x = x0 + mxm; x < x1 - mxm; x++)
                    {
                        total++;
                        if (x < 0 || y < 0 || x >= W || y >= H || !allowed.Contains(labels[y * W + x])) continue;
                        solid++;
                        int r, g, b; RGB(x, y, out r, out g, out b);
                        int key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
                        int n; counts.TryGetValue(key, out n); counts[key] = n + 1;
                        int[] s; if (!sums.TryGetValue(key, out s)) { s = new int[3]; sums[key] = s; }
                        s[0] += r; s[1] += g; s[2] += b;
                    }
                if (total == 0 || solid * 2 < total) { res[oy * outW + ox] = 0; continue; }
                int bestKey = -1; double best = -1;
                foreach (var kv in counts)
                {
                    int r = (kv.Key >> 8) * 16, g = ((kv.Key >> 4) & 15) * 16, b = (kv.Key & 15) * 16;
                    double score = kv.Value * (r + g + b < 150 ? 1.35 : 1.0); // keep outlines crisp
                    if (score > best) { best = score; bestKey = kv.Key; }
                }
                var sm = sums[bestKey]; int cnt = counts[bestKey];
                res[oy * outW + ox] = unchecked((int)0xFF000000) | ((sm[0] / cnt) << 16) | ((sm[1] / cnt) << 8) | (sm[2] / cnt);
            }
        return res;
    }

    // Mean x of solid pixels in the bottom rows (feet), used as a stable anchor.
    public static double FeetX(Comp c, int rows, int alphaMin)
    {
        double sum = 0; int n = 0;
        for (int y = Math.Max(c.Y0, c.Y1 - rows); y <= c.Y1; y++)
            for (int x = c.X0; x <= c.X1; x++) if (Solid(x, y, alphaMin)) { sum += x; n++; }
        return n > 0 ? sum / n : (c.X0 + c.X1) / 2.0;
    }

    public static void Save(int[] argb, int w, int h, string path)
    {
        using (var bmp = new Bitmap(w, h, PixelFormat.Format32bppArgb))
        {
            var data = bmp.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
            Marshal.Copy(argb, 0, data.Scan0, argb.Length);
            bmp.UnlockBits(data);
            bmp.Save(path, ImageFormat.Png);
        }
    }
}
