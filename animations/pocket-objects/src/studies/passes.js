import { createGeometry } from './geometry.js';
import { clamp, TAU, spring, advanceSpring, layout, passTarget, bookTarget, cueAt } from './motion.mjs';

export async function createPasses(stage, labs, palette, notify, player) {
  const canvas = document.createElement('canvas');
  canvas.id = 'gl';
  canvas.setAttribute('aria-hidden', 'true');
  stage.append(canvas);
  const { passes, books, coverTexture, renderer, scene, camera, clock } = await createGeometry(
    canvas,
    labs,
    palette,
  );
  const passHeight = 352;
  let stageWidth, stageHeight, stageScale, mobile;
  let metrics,
    pointerX = -1,
    dragging = null,
    spinAngle = 0;
  let elapsed = 0,
    simulation = 0,
    playing = false,
    snapScene = true,
    rowEntrance = false,
    still = false;
  let activeIndex = 0,
    showingDetail = false;
  const reduced = () => still;
  const paintCaption = () => player.select(activeIndex, showingDetail);
  const motion = passes.map(() => ({
    x: spring(0, 70, 13),
    z: spring(1, 90, 14),
    yaw: spring(0, 34, 6.6),
    swing: spring(0, 17, 2.1),
    twist: spring(0, 46, 3.4),
    fade: spring(0, 60, 14),
    depth: spring(0, 80, 17),
    hitX: 0,
    hitY: 0,
  }));
  function nudge(index, impulse) {
    const pass = motion[index];
    if (!pass || reduced()) return;
    pass.swing.s = clamp(-3, pass.swing.s + impulse, 3);
    pass.twist.s = clamp(-6, pass.twist.s - impulse * 1.6, 6);
  }
  function selectPass(index) {
    if (index === activeIndex) return;
    const direction = Math.sign(index - activeIndex);
    activeIndex = index;

    nudge(index, direction * 0.9);
    nudge(index - 1, -0.45);
    nudge(index + 1, 0.45);
    if (showingDetail) {
      motion[index].yaw.v -= 2.6 * direction;
      spinAngle = 0;
    }
    books.forEach((book, k) => {
      book.due = simulation + k * 0.045;
      // Merge rapid hover changes into one flip in flight, so a fast scrub never winds up.
      book.r.to = Math.min(book.r.to + TAU, (Math.floor(book.r.v / TAU) + 2) * TAU);
    });
    paintCaption();
  }
  function focusPass(on) {
    if (on === showingDetail) return;
    showingDetail = on;
    spinAngle = 0;
    const selected = motion[activeIndex];
    if (on) {
      selected.yaw.s -= 9;
      nudge(activeIndex, 1);
    } else {
      selected.yaw.v -= Math.round(selected.yaw.v / TAU) * TAU;
      motion.forEach((_, k) => nudge(k, k < activeIndex ? -0.9 : 0.9));
    }
    paintCaption();
  }

  function interact(index) {
    notify();
    playing = false;
    if (Number.isInteger(index)) selectPass(index);
  }
  function stagePoint(event) {
    const rect = canvas.getBoundingClientRect();
    return [
      ((event.clientX - rect.left) * stageWidth) / rect.width,
      ((event.clientY - rect.top) * stageHeight) / rect.height,
    ];
  }
  function bookAt(x, y) {
    return books.find((b) => Math.abs(b.x.v - x) < 55 * b.z.v && Math.abs(b.y.v - y) < 68 * b.z.v);
  }
  function hitTest(x, y) {
    let hit = -1,
      best = Infinity;
    motion.forEach((pass, k) => {
      if (showingDetail && k !== activeIndex) return;
      const offset = Math.abs(x - pass.hitX);
      const radius = pass.z.v * (k === activeIndex ? 144 : 130);
      const distance = offset / radius;
      if (
        y >= metrics.wire &&
        y < pass.hitY + passHeight * pass.z.v * 0.59 &&
        distance < 1.08 &&
        distance < best
      ) {
        best = distance;
        hit = k;
      }
    });
    return hit;
  }
  canvas.onpointermove = (event) => {
    if (!metrics) return;
    const [x, y] = stagePoint(event);
    const dx = pointerX < 0 ? 0 : x - pointerX;
    pointerX = x;

    if (dragging) {
      const gesture = dragging;
      gesture.moved ||= Math.hypot(x - gesture.x, y - gesture.y) > 7;
      if (gesture.spin) {
        spinAngle += dx * 0.011;
        motion[activeIndex].yaw.s += dx * 0.06;
        nudge(activeIndex, -dx * 0.004);
      } else if (gesture.moved && !mobile && !gesture.book) {
        const next = hitTest(x, y);
        if (next >= 0) selectPass(next);
      }
      return;
    }
    if (event.pointerType === 'touch' || player.paused) return;
    const book = bookAt(x, y);
    for (const item of books) item.hot = item === book;
    const hit = book ? -1 : hitTest(x, y);
    canvas.style.cursor = book
      ? 'pointer'
      : hit < 0
        ? showingDetail
          ? 'zoom-out'
          : ''
        : showingDetail
          ? 'grab'
          : 'pointer';
    if (book && !player.tour) interact();
    if (hit >= 0 && !showingDetail && !player.tour && (event.movementX || event.movementY || !playing)) {
      interact(hit);
      nudge(hit, clamp(-0.75, dx * 0.009, 0.75));
    }
  };
  canvas.onpointerleave = () => {
    if (!dragging) pointerX = -1;
    books.forEach((book) => (book.hot = false));
  };
  canvas.onpointerdown = (event) => {
    if (!metrics || event.button !== 0 || !event.isPrimary) return;
    const [x, y] = stagePoint(event);
    pointerX = x;

    const hit = hitTest(x, y);
    const book = bookAt(x, y);
    interact();
    dragging = { x, y, hit, spin: showingDetail && hit >= 0, book, moved: false };
    if (dragging.spin) canvas.style.cursor = 'grabbing';
    canvas.setPointerCapture(event.pointerId);
  };
  canvas.onlostpointercapture = () => {
    dragging = null;
  };
  canvas.onpointerup = (event) => {
    if (!dragging || !event.isPrimary) return;
    const { x, hit, spin, book, moved } = dragging;
    dragging = null;
    const distance = stagePoint(event)[0] - x;
    if (spin) {
      canvas.style.cursor = 'grab';
      spinAngle = Math.round(spinAngle / Math.PI) * Math.PI;
      if (!moved) focusPass(false);
    } else if (mobile && Math.abs(distance) > 40) {
      selectPass(clamp(0, activeIndex + (distance < 0 ? 1 : -1), 8));
    } else if (!moved && book) {
      player.openBook(book.k);
    } else if (!moved && showingDetail) {
      focusPass(false);
    } else if (!moved && hit >= 0) {
      const already = activeIndex === hit;
      selectPass(hit);
      if (!mobile || already) focusPass(true);
    }
  };
  // Keep the eyelet and hit targets in screen space, even when a pass travels
  // towards the camera. The two pivots give the strap and the card separate inertia.
  function placePasses(dt, time, snap) {
    const { w, h, eyelet } = metrics;
    const armLength = 520;
    motion.forEach((state, index) => {
      const selected = index === activeIndex;
      const target = passTarget(metrics, index, activeIndex, showingDetail);
      state.x.to = target.x;
      state.z.to = target.scale;
      state.yaw.to = target.yaw + (selected ? spinAngle : 0);
      state.fade.to = target.fade;
      state.depth.to = target.depth;
      const previousX = state.x.v;
      const x = advanceSpring(state.x, dt, snap);
      const size = advanceSpring(state.z, dt, snap);
      // On the return cut the passes unroll in a short wave, then settle on the wire.
      const t = Math.max(0, elapsed - index * 0.029);
      const wave = rowEntrance ? Math.exp(-6.75 * t) : 0;
      const yaw = advanceSpring(state.yaw, dt, snap) + wave * 1.4 * Math.cos(t * 9);
      const fade = Math.max(advanceSpring(state.fade, dt, snap), wave);
      const depth = advanceSpring(state.depth, dt, snap);
      // Acceleration at the anchor drags the strap while the pass swings behind it.
      const travelled = snap ? 0 : x - previousX;
      state.swing.s -= travelled * 0.011;
      state.twist.s += travelled * 0.02;
      state.swing.to = 0.012 * Math.sin(time * 0.9 + index * 0.7);
      state.twist.to = 0.018 * Math.sin(time * 1.3 + index * 1.1);
      const arm = 0.55 * clamp(-0.5, advanceSpring(state.swing, dt, snap), 0.5);
      const twist = 0.5 * clamp(-0.6, advanceSpring(state.twist, dt, snap), 0.6);
      const pass = passes[index];
      const ratio = (camera.position.z - depth) / camera.position.z;
      const slotY = eyelet - wave * h * 0.048 * Math.cos(13 * t);
      pass.root.position.set((x - w / 2) * ratio, (h / 2 - slotY + armLength) * ratio, depth);
      pass.root.scale.setScalar(size * ratio);
      pass.arm.rotation.z = arm;
      pass.hang.position.y = -armLength / size;
      pass.hang.rotation.set(
        0.03 * Math.sin(time * 1.1 + index * 2),
        yaw + 0.06 * Math.sin(time * 0.8 + index),
        twist,
      );
      pass.root.visible = pass.sh.visible = fade < 0.992;
      pass.fade.value = clamp(0, fade, 1);
      pass.uy.value = Math.sin(yaw) * 0.9 + 0.12 * Math.sin(time * 0.7 + index);
      state.hitX = x + Math.sin(arm) * armLength + Math.sin(arm + twist) * 156 * size;
      state.hitY = slotY + (Math.cos(arm) - 1) * armLength + Math.cos(arm + twist) * 156 * size;
      pass.sh.position.set(state.hitX - w / 2 + 16, h / 2 - state.hitY - 34 * size, -190);
      pass.sh.scale.set(size * 1.1 * Math.max(0.32, Math.abs(Math.cos(yaw))), size * 1.1, 1);
      pass.sh.rotation.z = arm + twist;
    });
  }

  function placeBooks(dt, time, snap) {
    const anchor = motion[activeIndex].x.v;
    const { w, h } = metrics;
    books.forEach((book) => {
      const k = book.k;
      const target = bookTarget(metrics, k, anchor, showingDetail);
      // Swap the artwork with the back facing the viewer. Start each flip 45ms later.
      if (book.lab !== activeIndex && (snap || book.lab < 0 || simulation >= book.due + 0.19)) {
        const front = coverTexture(activeIndex, k);
        book.front.map = front;
        book.front.needsUpdate = true;
        book.cloth.color.set(front.userData.spine);
        book.lab = activeIndex;
      }
      book.x.to = target.x;
      book.y.to = target.y + 4 * Math.sin(time * 1.1 + k * 0.6) - (book.hot ? 16 * target.scale : 0);
      book.z.to = target.scale * (book.hot ? 1.16 : 1);
      const x = advanceSpring(book.x, dt, snap);
      const entry = rowEntrance ? Math.max(0, elapsed - k * 0.035) : 10;
      const y = advanceSpring(book.y, dt, snap) + h * 0.38 * Math.exp(-8 * entry) * Math.cos(entry * 7);
      const size = advanceSpring(book.z, dt, snap);
      const spin = snap || simulation >= book.due ? advanceSpring(book.r, dt, snap) : book.r.v;
      const yaw = spin + 0.1 * Math.sin(time * 0.7 + k * 0.6) + 0.24;
      const roll = target.tilt + 0.012 * Math.sin(time * 0.9 + k) - book.x.s * 0.0004;
      book.m.visible = book.sh.visible = y < h + 130;
      book.m.position.set(x - w / 2, h / 2 - y, -60);
      book.m.scale.setScalar(size);
      book.m.rotation.set(-0.1 + 0.1 * Math.sin(time * 0.6 + k), yaw, roll);
      book.sh.position.set(x - w / 2 + 8, h / 2 - y - 24 * size, -130);
      book.sh.scale.set(size * 0.37 * Math.max(0.3, Math.abs(Math.cos(yaw))), size * 0.37, 1);
      book.sh.rotation.z = roll;
    });
  }
  let qualityScale = 1,
    samples = 0,
    sampleTime = 0;
  function resizeStage() {
    const width = stage.clientWidth,
      height = stage.clientHeight;
    if (!width || !height) return;
    metrics = layout(width, height);
    ({ w: stageWidth, h: stageHeight, scale: stageScale, mobile } = metrics);
    const pixelRatio = Math.max(1, Math.min(devicePixelRatio || 1, mobile ? 2 : 1.75) * qualityScale);
    renderer.setPixelRatio(pixelRatio * stageScale);
    renderer.setSize(stageWidth, stageHeight, false);

    camera.aspect = stageWidth / stageHeight;
    const distance = stageHeight / (2 * Math.tan((11 * Math.PI) / 180));
    camera.position.set(0, 0, distance);
    camera.far = distance * 3;
    camera.updateProjectionMatrix();
    pointerX = -1;
    snapScene = true;
  }
  function samplePerformance(dt) {
    if (dt <= 0 || dt > 0.12 || devicePixelRatio <= 1) return;
    sampleTime += dt;
    if (++samples < 60) return;
    const floor = 1 / Math.min(devicePixelRatio || 1, mobile ? 2 : 1.75);
    if (qualityScale > floor && sampleTime / samples > 0.026) {
      qualityScale = Math.max(floor, qualityScale * 0.84);
      resizeStage();
    }
    samples = sampleTime = 0;
  }

  function reset(index, _, { entrance, detail, reduce }) {
    activeIndex = index;
    showingDetail = detail;
    rowEntrance = entrance;
    still = reduce;
    dragging = null;
    spinAngle = 0;
    canvas.style.cursor = '';
    for (const book of books) {
      book.hot = false;
      book.lab = -1;
      book.r.to = book.due = 0;
    }
    resizeStage();
  }
  function frame(dt, time, auto, reduce) {
    elapsed = time;
    simulation += dt;
    still = reduce;
    playing = auto;
    if (!metrics) resizeStage();
    if (!metrics) return;
    if (auto && !rowEntrance && elapsed < 5.6) {
      const [, index, detail = false] = cueAt(elapsed * 1000);
      selectPass(index);
      focusPass(detail);
    }
    if (elapsed >= 1.5 || still) rowEntrance = false;
    samplePerformance(dt);
    const now = still ? 2.2 : simulation + 2.2;
    clock.value = now;
    placePasses(dt, now, snapScene || still);
    placeBooks(dt, now, snapScene || still);
    snapScene = false;
    renderer.render(scene, camera);
  }
  function key(key) {
    switch (key) {
      case 'Escape':
        focusPass(false);
        break;
      case 'Enter':
        focusPass(!showingDetail);
        break;
      case 'ArrowLeft':
        selectPass((activeIndex + labs.length - 1) % labs.length);
        break;
      case 'ArrowRight':
        selectPass((activeIndex + 1) % labs.length);
        break;
    }
  }
  return { reset, frame, key, resize: resizeStage };
}
