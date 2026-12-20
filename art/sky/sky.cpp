// Jingle Junction – original alpine horizon baker.
// Separate cylindrical layers share an azimuth origin along -Z. For each layer
// the output rows correspond to the slope (world height / cylinder radius).
#include <algorithm>
#include <atomic>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <random>
#include <stdexcept>
#include <string>
#include <thread>
#include <vector>
#include <webp/encode.h>
using namespace std;
using U = uint32_t;
using F = float;
struct Col {
  F r, g, b;
  Col operator+(Col z) const { return {r + z.r, g + z.g, b + z.b}; }
  Col operator*(F z) const { return {r * z, g * z, b * z}; }
};
inline F mix(F a, F b, F f) { return a + (b - a) * f; }
inline Col mix(Col a, Col b, F f) { return a * (1 - f) + b * f; }
inline F sat(F a) { return clamp(a, 0.f, 1.f); }
inline F sm(F a, F b, F t) {
  F x = sat((t - a) / (b - a));
  return x * x * (3 - 2 * x);
}
inline F rhash(int x, int y = 0) {
  U h = (U)x * 0x1f123bb5u ^ (U)y * 0x5f356495u;
  h = (h ^ (h >> 16)) * 0x7feb352du;
  h = (h ^ (h >> 15)) * 0x846ca68bu;
  return ((h ^ (h >> 16)) >> 8) * 0.0000000596046448f;
}
inline F sq(F f) { return f * f; }
inline F noise(F x, F y) {
  int ix = floor(x), iy = floor(y);
  F a = x - ix, b = y - iy;
  a = a * a * (3 - 2 * a);
  b = b * b * (3 - 2 * b);
  return mix(mix(rhash(ix, iy), rhash(ix + 1, iy), a),
             mix(rhash(ix, iy + 1), rhash(ix + 1, iy + 1), a), b) *
             2 -
         1;
}
inline F fbm(F x, F y, int n) {
  F sum = 0, amt = 1;
  for (int i = 0; i < n; ++i) {
    sum += amt * noise(x, y);
    amt *= .51;
    F xx = x;
    x = 1.68 * x - 1.26 * y + 3.5;
    y = 1.26 * xx + 1.68 * y + 7.4;
  }
  return sum;
}
constexpr int W = 16384, H = 1536;

vector<unsigned char> img(W * H * 4);
template <class R> void parallel(int count, R func) {
  atomic<int> q = 0;
  vector<thread> ts;
  for (int i = 0; i < 9; i++)
    ts.emplace_back([&]() {
      int x;
      while ((x = q++) < count)
        func(x);
    });
  for (auto &t : ts)
    t.join();
}
namespace alps {
constexpr int N = 4096;
constexpr F D = 5.f / N;
F terrain[N][N];

// Three irregular rings of tilted, intersecting pyramids. Distort coordinates
// before taking their union to make the main ridges, then cut smaller gullies.
F mountain(F x, F y) {
  F r = hypot(x, y);
  if (r < .28 || r > 2.34)
    return -.4;

  F X = x + fbm(x * 5 + 3, y * 5, 4) * .032f;
  F Y = y + fbm(x * 5 + 39, y * 5 + 91, 4) * .036f;
  F a = atan2(X, Y), d = hypot(X, Y);
  F ridge = .01;
  for (int k = 0; k < 3; k++) {
    F phase = a * float(k == 0 ? 21 : k == 1 ? 33 : 19) / (2 * M_PI) + k * .322f;
    int center = floor(phase);
    for (int t = center - 1; t <= center + 1; t++) {
      int L = k == 0 ? 21 : k == 1 ? 33 : 19;
      int id = (t + L) % L;
      F f = phase - t - (rhash(id, k + 475) * .62f + .14f);
      F u = rhash(id + 3, 7 * k + 366), v = rhash(7 + id, 83 * k + 19);
      F R = (k == 0 ? 1.18f : k == 1 ? 1.84f : .695f) * (.89 + u * .2);
      F h = (k == 0 ? .144f + v * .141f : k == 1 ? .142f + v * .094f : .063f + v * .068f);
      F qx = f * (2 * M_PI / L) * R, qy = d - R;
      F tilt = (rhash(id, 17 + k) - .5f) * .95;
      F xx = qx + tilt * qy, yy = qy - .32f * qx;
      F dist = .58f * sqrt(xx * xx + yy * yy) + .42f * max(abs(xx), abs(yy));
      ridge = max<F>(ridge, R * h - dist * (k == 0 ? .77f : k == 1 ? .62f : .38f));
    }
  }
  // Place the tallest summit off-axis to leave room for the tree and moon.
  auto cone = [&](F az, F R, F height, F sharp, F tilt) {
    F xx = (a - az) * R, yy = d - R;
    xx += tilt * yy;
    F distance = .38 * hypot(xx, yy) + .62 * max(abs(xx), abs(yy));
    ridge = max(ridge, R * height - distance * sharp);
  };
  cone(.26, 1.26, .322, .92, .41);
  cone(.16, 1.37, .255, .67, .28);
  cone(.45, 1.1, .238, .8, -.8);
  cone(-.48, 1.13, .253, .75, -.55);
  cone(-.12, 1.27, .191, .83, -.1);
  F warp = fbm(X * 11, Y * 11, 3);
  F height = .018f * fbm(4 * x + 9, 4 * y + 19, 6);
  F a1 = .068f, xx = x * 8 + warp * .23f, yy = y * 8;
  for (int i = 0; i < 7; i++) {
    F z = abs(noise(xx, yy));
    height += (.31f - z) * a1;
    a1 *= .52f;
    F temp = xx;
    xx = xx * 1.7f - yy * 1.1f + 11.6f;
    yy = temp * 1.12f + yy * 1.7f + 13.15f;
  }
  F h = ridge + height * (.27f + .68f * sm(.06, .21, ridge));
  return max(.009f, h) * sm(.31, .57, r) - .10f * (1 - sm(.26, .45, r));
}
F sample(F x, F y) {
  F u = clamp(x / D + N / 2, 0.f, N - 1.1f), v = clamp(y / D + N / 2, 0.f, N - 1.1f);
  int i = int(u), j = int(v);
  return mix(mix(terrain[j][i], terrain[j][i + 1], u - i),
             mix(terrain[j + 1][i], terrain[j + 1][i + 1], u - i), v - j);
}
// Infer snow retention from local slope, cast a ray toward the setting sun,
// and estimate ambient occlusion from terrain curvature on multiple scales.
Col shade(F x, F y, F r, F h, F s) {
  F dx = (sample(x + D, y) - sample(x - D, y)) / (2 * D);
  F dy = (sample(x, y + D) - sample(x, y - D)) / (2 * D);
  F normal = 1 / sqrt(1 + dx * dx + dy * dy);
  F lit = normal * (.91f * dx + .1f * dy + .33f);
  F shadow = -5;
  F cavity = 0;
  for (F q = D * 2; q < .64; q *= 1.255f) {
    shadow = max(shadow, (sample(x - q * .91f, y - q * .1f) - h) / q);
    cavity +=
        (h - .25f * (sample(x + q, y) + sample(x - q, y) + sample(x, y + q) + sample(x, y - q))) /
        q;
  }
  F vis = sm(.47, .28, shadow);
  F grain = rhash(int(x * 4729 + 100), int(y * 6521));
  F snow = sm(.45, .76,
              normal - .31f * dx * .15f + .15f * (grain - .5f) + .09f * fbm(91 * x, 91 * y, 3) -
                  .12f * (1 - sm(.055, .15, h)));
  F ao = clamp(.88f + cavity * .094f, .54f, 1.14f);
  Col sky = mix({21, 36, 60}, {71, 94, 132}, snow) * ao;
  Col alpine = mix({67, 59, 69}, {180, 146, 131}, snow);
  Col color = sky + alpine * (sm(.1, .95, lit) * vis * .98f);
  F mist = .14f + .43f * sm(.65, 2.3, r) + .24f * sm(.162, .043, s);
  color = mix(color, {87, 118, 157}, mist);
  F clouds = expf(-sq((s - .102f) * 22.f)) * (.27f + .16f * fbm(2.6f * x, 3 * y, 4));
  color = mix(color, {169, 181, 207}, sat(clouds) * .8f);
  return color;
}
// Sweep from the observer toward the horizon. A sample contributes to the
// first open rows only if its elevation angle exceeds all foreground samples.
void render() {
  parallel(N, [](int j) {
    for (int i = 0; i < N; i++)
      terrain[j][i] = mountain((i - N / 2) * D, (j - N / 2) * D);
  });
  parallel(W, [](int i) {
    F theta = ((i + .5) / W - .5) * 2 * M_PI;
    F dx = sin(theta), dy = cos(theta);
    int row = 0;
    for (F r = .32f; r < 2.36f; r += D * .44f) {
      F x = r * dx, y = r * dy;
      F h = sample(x, y), s = h / r;
      int up = min(H, int(H * (s + .09) / .58));
      if (up <= row)
        continue;
      Col c = shade(x, y, r, h, s);
      while (row < up) {
        int j = (H - 1 - row) * W * 4 + i * 4;
        img[j] = clamp(c.r, 0.f, 255.f);
        img[j + 1] = clamp(c.g, 0.f, 255.f);
        img[j + 2] = clamp(c.b, 0.f, 255.f);
        img[j + 3] = 255;
        row++;
      }
    }
  });
}
} // namespace alps
namespace wood {

const int width = 16384, height = 1024;
struct Pixel {
  Col c;
  float alpha;
};
Pixel forest[height][width];
F tau = 2 * M_PI;
std::mt19937 g(195789);
float rnd() { return g() * 2.328306e-10f; }
float rr(float a, float b) { return mix(a, b, rnd()); }
float heightAt(float x, int layer) {
  F a = (x / width - .5) * tau;
  F phase = layer * .6f;
  F pattern = .018f * sin(a * 8 + phase) + .015f * sin(a * 5 - phase * 1.2f) +
              .008f * cos(a * 13 + phase * 5.7f);
  F ripple = .005f * fbm(23 * cos(a), 23 * sin(a), 5);
  F base = .106f - layer * .022f + pattern + ripple;
  return (.21f - base) * height / .39f;
}
void stroke(int x, int y, Col color, float alpha = 1) {
  if (y < 0 || y >= height)
    return;
  auto &p = forest[y][x & (width - 1)];
  if (alpha >= 1) {
    p = {color, 1};
    return;
  }
  p.c = mix(p.c, color, alpha);
  p.alpha = p.alpha + (1 - p.alpha) * alpha;
}
void blade(int x, int y, int x2, int y2, Col color, float thick) {
  float n = max(1, max(abs(x2 - x), abs(y2 - y))), sx = (x2 - x) / n, sy = (y2 - y) / n;
  for (int i = 0; i < n; i++) {
    float w = thick * (1. - i / n) + .1;
    for (int j = -int(w * .55); j <= int(w * .55); j++) {
      stroke(x + int(i * sx), y + int(i * sy) + j, color, sat(w));
    }
  }
}
void pine(int x, int bottom, F size, Col body, F snow) {
  F stretch = rr(.12, .22);
  int top = bottom - size;
  F shade = rr(.79, 1.18);
  body = body * shade;
  Col rim = mix(body, {203, 215, 248}, snow);
  for (int y = 0; y < size; y++)
    stroke(x, top + y, body);
  F branches = 18 + size * .21;
  for (int i = branches; i >= 0; i--) {
    float frac = rr(.08, .15) + i / branches * .78;
    F arm = pow(frac, .7) * stretch * size * rr(.55, 1.);
    int from = top + frac * size;
    for (int side : {-1, 1}) {
      F length = arm * rr(.62, 1.);
      int end = x + side * length, to = from + length * rr(.13, .63);
      F w = size * .051;
      blade(x, from, end, to, body * rr(.81, 1.08), w);
      for (int j = 0; j < length; j += 2) {
        F z = j / length;
        int xx = x + side * j, yy = from + z * (to - from);
        blade(xx, yy, xx + side * rr(1, 4), yy + rr(.6, 5), body * rr(.8, 1.), w * .56);
      }
      if (rnd() < .86)
        blade(x, from - 1, end, to - 1, mix(body, rim, rnd() * (side < 0 ? 1. : .74)), w * .48);
    }
  }
}
void glow(int x, int y, float size, Col color) {
  for (int j = -size; j <= size; j++)
    for (int i = -size; i <= size; i++) {
      if (y + j < 0 || y + j >= height)
        continue;
      F intensity = exp(-7.f * (i * i + j * j) / (size * size));
      auto &p = forest[y + j][(x + i) & (width - 1)];
      p.c = p.c + color * intensity;
    }
}
void home(int x, int y, int w, F atmosphere) {
  int h = w * rr(.48, .86);
  F tilt = rr(.25, .65);

  Col cold = {94, 125, 165}, wall = {44, 46, 59};
  F hue = rr(.7, 1.);
  for (int j = 0; j < w; j++) {
    int rise = h * .58f * (1. - abs((j - tilt * w) / (j < tilt * w ? tilt * w : w * (1. - tilt))));
    for (int k = 0; k < h + rise; k++) {
      Col side = j < tilt * w ? wall * 1.12f : wall;
      if (k > h + rise - w * .18)
        side = j < tilt * w ? Col{171, 191, 221} : Col{116, 143, 178};
      if (k > h + rise - w * .24 && k <= h + rise - w * .18)
        side = {33, 34, 45};
      stroke(x + j, y - k, mix(side, cold, atmosphere));
    }
  }
  for (int floor = 0; floor < 2; floor++)
    for (int i = 0; i < 3; i++) {
      if (rnd() < .32)
        continue;
      int a = x + (i + .55f) * w / 3, b = y - h * (floor * .32 + .22f);
      Col win = mix({255, 171, 72}, {255, 238, 174}, rnd()) * hue;
      for (int j = -w * .041; j <= w * .041; j++) {
        for (int k = -h * .095; k <= h * .095; k++)
          stroke(a + j, b + k, win);
      }
      glow(a, b, w * .34, {75, 38, 9});
    }
  glow(x + w / 2, y - h * .4, w * 1.7, {26, 12, 4});
}
// Draw seven rolling hill silhouettes, back to front. The foremost bank
// covers the lower fir branches and the base of the previous village.
void render() {
  for (int layer = 0; layer < 7; layer++) {
    F t = layer / 6.f;
    Col body = mix({60, 83, 117}, {14, 33, 52}, t);
    Col snow = mix({108, 138, 175}, {86, 113, 152}, t);
    for (int i = 0; i < width; i++) {
      int edge = heightAt(i, layer);
      for (int j = edge; j < height; j++) {
        F brightness = .76f + rr(-.09, .08) + .18f * noise(i * .006f + layer, j * .031f);
        stroke(i, j, snow * brightness);
      }
    }
    for (int i = 0; i < 3100 - layer * 310; i++) {
      int x = rnd() * width;
      int bottom = heightAt(x, layer) + rr(2, 55);
      F length = (30 + t * 70) * rr(.47, 1.35);
      if (noise(x * .002f + layer * 17, layer * 34.5f) < -.44f && rnd() < .62)
        continue;
      pine(x, bottom, length, body, .12f + t * .38f);
    }
    if (layer == 2 || layer == 4 || layer == 1) {
      for (int k = 0; k < 12; k++) {
        int baseX = (k + rnd()) * width / 12;
        if (k == 6)
          baseX = width * .5f + rr(410, 960);
        if (k == 5)
          baseX = width * .5f - rr(400, 960);
        int count = rr(6, 22);
        for (int j = 0; j < count; j++) {
          int x = baseX + rr(-190, 190);
          int y = heightAt(x, layer) + rr(-14, 45);
          int w = rr(14, 28) + layer * 3;
          home(x, y, w, rr(.24, .62));
        }
      }
    }
    // Veil of cold air between the hills.
    for (int x = 0; x < width; x++)
      for (int y = 130; y < height; y++) {
        auto &p = forest[y][x];
        F band = .5f + .5f * noise(x * .002f, y * .01f + layer * 47);
        p.c = mix(p.c, {120, 151, 189},
                  (.048f + .115f * band) * sm(140 + layer * 54, 360 + layer * 54, y));
      }
  }
  for (int y = 0; y < height; y++)
    for (int x = 0; x < width; x++) {
      auto &p = forest[y][x];
      int i = (y * width + x) * 4;
      img[i] = clamp(p.c.r, 0.f, 255.f);
      img[i + 1] = clamp(p.c.g, 0.f, 255.f);
      img[i + 2] = clamp(p.c.b, 0.f, 255.f);
      img[i + 3] = sat(p.alpha) * 255;
    }
}
} // namespace wood

// Reduce the supersampled horizon by 2x with a separable Lanczos filter.
// Premultiply alpha before filtering to preserve ridgelines against the sky.
struct Pixel {
  Col color;
  F alpha;
};
void encode(int height, const string &name) {
  constexpr int width = W / 2;
  constexpr int taps = 12;
  auto sinc = [](F x) { return sinf(M_PI * x) / (M_PI * x); };
  F weights[taps], total = 0;
  for (int i = 0; i < taps; i++) {
    F dist = (i - 5.5f) / 2;
    weights[i] = sinc(dist) * sinc(dist / 3);
    total += weights[i];
  }
  for (F &w : weights)
    w /= total;
  vector<Pixel> half(width * height);
  parallel(height, [&](int y) {
    for (int x = 0; x < width; x++) {
      Pixel acc{};
      for (int k = 0; k < taps; k++) {
        int sx = (2 * x + k - 5 + W) % W;
        auto p = img.data() + 4 * (y * W + sx);
        F w = (p[3] / 255.f) * weights[k];
        acc.color = acc.color + Col{F(p[0]), F(p[1]), F(p[2])} * w;
        acc.alpha += w;
      }
      half[y * width + x] = acc;
    }
  });
  vector<unsigned char> rgba(width * height * 2);
  parallel(height / 2, [&](int y) {
    auto byte = [](F v) { return static_cast<unsigned char>(clamp(v + .5f, 0.f, 255.f)); };
    for (int x = 0; x < width; x++) {
      Pixel acc{};
      for (int k = 0; k < taps; k++) {
        int sy = clamp(2 * y + k - 5, 0, height - 1);
        auto p = half[sy * width + x];
        acc.color = acc.color + p.color * weights[k];
        acc.alpha += p.alpha * weights[k];
      }
      if (acc.alpha <= 0)
        continue;
      int i = 4 * (y * width + x);
      Col c = acc.color * (1.f / acc.alpha);
      rgba[i] = byte(c.r);
      rgba[i + 1] = byte(c.g);
      rgba[i + 2] = byte(c.b);
      rgba[i + 3] = byte(acc.alpha * 255);
    }
  });
  uint8_t *compressed = nullptr;
  size_t length = WebPEncodeRGBA(rgba.data(), width, height / 2, width * 4, 95, &compressed);
  if (!length)
    throw runtime_error("WebP encoding failed");
  FILE *output = fopen(name.c_str(), "wb");
  if (!output)
    throw runtime_error("Cannot open " + name);
  const auto written = fwrite(compressed, 1, length, output);
  WebPFree(compressed);
  if (fclose(output) != 0 || written != length)
    throw runtime_error("Cannot write " + name);
  printf("%s, %dx%d, %zu bytes\n", name.c_str(), width, height / 2, length);
}
int main() {
  alps::render();
  encode(H, "sky-alps.webp");
  wood::render();
  encode(wood::height, "sky-forest.webp");
}
