(() => {
  const figure = document.querySelector('.coordination-demo');
  const canvas = figure.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const play = figure.querySelector('[data-play]');
  const restart = figure.querySelector('[data-reset]');
  const status = figure.querySelector('[data-status]');
  const stages = [...figure.querySelectorAll('[data-stage]')];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const colors = [
    { body: '#48576e', top: '#79899e', side: '#3c495c', ink: '#405169' },
    { body: '#8d495b', top: '#bb7385', side: '#703748', ink: '#944258' },
    { body: '#357674', top: '#72aaa2', side: '#285f60', ink: '#307875' },
    { body: '#a8672a', top: '#e1ad60', side: '#885224', ink: '#784a1e' }
  ];
  const lanes = { B: 1, C: 3 };
  const names = ['A', 'B', 'C'];
  // The last two trials share the initial state and the opponent. Only the handoff changes.
  const trials = [
    { guarded: 'C', partner: 'B', action: 'Run first delivery' },
    { guarded: 'B', partner: 'B', action: 'Switch opponent’s lane' },
    { guarded: 'B', partner: 'C', action: 'Hand off to C instead' }
  ];
  const dock = { x: 7, y: 2 };
  let trialIndex, trial, agents, courier, phase, outcome, transfer, waypoint, route;
  let running = false, lastTime = null, frame = 0;

  function setup(index) {
    cancelAnimationFrame(frame);
    trialIndex = index;
    trial = trials[index];
    agents = [{ x: .4, y: 2 }, { x: 3, y: lanes.B }, { x: 3, y: lanes.C }];
    courier = agents[names.indexOf(trial.partner)];
    phase = 'ready';
    outcome = '';
    transfer = 0;
    waypoint = 0;
    // Every courier follows this same rule: approach its crossing, check the blocker, then deliver.
    route = [{x:4.1, y:courier.y}, {x:6, y:courier.y}, {x:6, y:dock.y}, {x:6.6, y:dock.y}];
    running = false;
    lastTime = null;
  }

  function moveTo(agent, target, distance) {
    const dx = target.x - agent.x, dy = target.y - agent.y;
    const remaining = Math.hypot(dx, dy);
    if (remaining <= distance) {
      Object.assign(agent, target);
      return true;
    }
    agent.x += dx * distance / remaining;
    agent.y += dy * distance / remaining;
    return false;
  }

  function finish(result) {
    outcome = result;
    phase = 'done';
    running = false;
    present();
  }

  function advance(seconds) {
    const distance = 2.4 * seconds;
    if (phase === 'meet') {
      if (moveTo(agents[0], {x:2.25, y:lanes[trial.partner]}, distance)) phase = 'transfer';
    } else if (phase === 'transfer') {
      transfer = Math.min(1, transfer + seconds / .48);
      if (transfer === 1) {
        phase = 'carry';
        present();
      }
    } else if (phase === 'carry' && moveTo(courier, route[waypoint], distance)) {
      if (waypoint === 0 && courier.y === lanes[trial.guarded]) finish('blocked');
      else if (++waypoint === route.length) finish('delivered');
    }
  }

  function project(x, y, z = 0) {
    return [300 + (x - 3.5) * 43 - (y - 2) * 36, 137 + (x - 3.5) * 12 + (y - 2) * 21 - z * 39];
  }

  function polygon(points, fill) {
    ctx.beginPath();
    points.forEach((p, i) => i ? ctx.lineTo(...project(...p)) : ctx.moveTo(...project(...p)));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function line(points, color, width = 1) {
    ctx.beginPath();
    points.forEach((p, i) => i ? ctx.lineTo(...project(...p)) : ctx.moveTo(...project(...p)));
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function box(x, y, w, d, bottom, top, shades) {
    const l = x - w / 2, r = x + w / 2, b = y - d / 2, f = y + d / 2;
    polygon([[l,f,bottom],[r,f,bottom],[r,f,top],[l,f,top]], shades[1]);
    polygon([[r,b,bottom],[r,f,bottom],[r,f,top],[r,b,top]], shades[2]);
    polygon([[l,b,top],[r,b,top],[r,f,top],[l,f,top]], shades[0]);
  }

  function drawCourse() {
    ctx.fillStyle = '#f4f6f5';
    ctx.fillRect(0, 0, 600, 270);
    box(3.55,2.05,8.12,5.12,-.32,-.31,['#e1e5e3','#e1e5e3','#e1e5e3']);
    box(3.5,2,8,5,-.24,0,['#f7f8f5','#b5bfba','#ced6d0']);
    for (let x = -.5; x <= 7.5; x++) line([[x,-.5],[x,4.5]], '#d0d7d2');
    for (let y = -.5; y <= 4.5; y++) line([[-.5,y],[7.5,y]], '#d0d7d2');

    const {x,y} = dock, r = .46;
    polygon([[x-r,y-r],[x+r,y-r],[x+r,y+r],[x-r,y+r]],'#deeae4');
    line([[x-r,y-r],[x+r,y-r],[x+r,y+r],[x-r,y+r],[x-r,y-r]],'#547669',2);
    line([[x-.16,y],[x-.04,y+.13],[x+.22,y-.15]],'#547669',2.6);
  }

  function barrier(y) {
    box(4.95,y,.15,.87,0,.39,['#bdc9c7','#a4b5b1','#889e99']);
  }

  function wheel(x, y) {
    const [sx,sy] = project(x,y,.15);
    ctx.fillStyle = '#344447';
    ctx.beginPath();
    ctx.ellipse(sx,sy,6.7,5.4,.22,0,2*Math.PI);
    ctx.fill();
    ctx.fillStyle = '#b9c5c2';
    ctx.beginPath();
    ctx.ellipse(sx+.8,sy,2.8,2.5,.22,0,2*Math.PI);
    ctx.fill();
  }

  function rover(x, y, i) {
    const c = colors[i];
    const [sx,sy] = project(x+.04,y+.05);
    ctx.fillStyle = 'rgba(35,53,55,.14)';
    ctx.beginPath();
    ctx.ellipse(sx,sy,22,9,.12,0,2*Math.PI);
    ctx.fill();
    wheel(x-.2,y-.23);
    wheel(x+.2,y-.23);
    box(x,y,.66,.49,.15,.36,[c.top,c.body,c.side]);
    wheel(x-.2,y+.25);
    wheel(x+.2,y+.25);
    box(x-.04,y,.37,.36,.36,.52,['#ecf1eb',c.body,c.side]);
    box(x+.08,y,.09,.26,.52,.55,['#466166','#485d60','#35494b']);
  }

  function draw() {
    const ratio = Math.min(window.devicePixelRatio || 1, 3);
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    if (width !== canvas.width) {
      canvas.width = width;
      canvas.height = Math.round(width * 270 / 600);
    }
    ctx.setTransform(canvas.width / 600, 0, 0, canvas.height / 270, 0, 0);
    ctx.lineCap = 'round';
    drawCourse();
    const lane = lanes[trial.partner];
    const ink = colors[names.indexOf(trial.partner)].ink;
    const course = [[.4,2],[2.25,lane],[3,lane],[6,lane],[6,2],[7,2]];
    ctx.setLineDash([4,5]);
    line(course, ink, 1.8);
    ctx.setLineDash([]);

    const objects = [0,2,4].map(y => ({
      depth: project(4.95,y)[1], paint: () => barrier(y)
    }));
    const guard = {x:4.95, y:lanes[trial.guarded]};
    objects.push({depth:project(guard.x,guard.y)[1], paint:() => rover(guard.x,guard.y,3)});
    agents.forEach(({x,y}, i) => objects.push({depth:project(x,y)[1], paint:() => rover(x,y,i)}));
    let parcel = agents[0], height = .55;
    if (outcome === 'delivered') { parcel = dock; height = .02; }
    else if (phase === 'carry' || outcome === 'blocked') parcel = courier;
    else if (phase === 'transfer') parcel = {
      x:agents[0].x + (courier.x - agents[0].x) * transfer, y:lane
    };
    objects.push({depth:project(parcel.x,parcel.y)[1]+1, paint:() =>
      box(parcel.x,parcel.y,.28,.27,height,height+.25,['#ffde8f','#c99c48','#af8038'])});
    objects.sort((a,b) => a.depth - b.depth).forEach(o => o.paint());
    agents.forEach(({x,y}, i) => label(names[i], x, y, 1.02, colors[i].ink));
    label('Blocker', guard.x, guard.y, .96, colors[3].ink);
    label('Dock',7.1,2.57,.02,'#48625a');
  }

  function label(text, x, y, height, color) {
    const [sx,sy] = project(x,y,height);
    ctx.font = '700 16px "DM Sans", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#f4f6f5';
    ctx.strokeText(text,sx,sy);
    ctx.fillStyle = color;
    ctx.fillText(text,sx,sy);
  }

  function present() {
    let action = trial.action;
    if (running) action = 'Pause';
    else if (phase === 'done') action = trials[trialIndex + 1]?.action || 'Replay from start';
    else if (phase !== 'ready') action = 'Resume';
    play.textContent = action;
    restart.hidden = phase === 'ready' || (phase === 'done' && trialIndex === trials.length - 1);

    stages.forEach((stage, index) => {
      stage.className = '';
      stage.removeAttribute('aria-current');
      if (index < trialIndex) stage.classList.add(index === 1 ? 'fail' : 'pass');
      if (index === trialIndex) {
        stage.classList.add(phase === 'done' ? (outcome === 'blocked' ? 'fail' : 'pass') : 'current');
        stage.setAttribute('aria-current', 'step');
      }
    });

    let message = trial.guarded + '’s route is blocked. A hands off to ' + trial.partner + '.';
    if (phase === 'carry') message = trial.partner + ' has the parcel. ' + trial.guarded + '’s route is blocked.';
    if (outcome === 'blocked') message = 'B has the parcel but cannot pass. C’s lane is open.';
    if (outcome === 'delivered') message = trialIndex === 0
      ? 'B delivered the parcel. Now let the opponent guard B’s lane.'
      : 'C delivered with the same courier rule. Only A’s choice of partner changed.';
    status.textContent = message;
  }

  function animate(now) {
    if (!running) return;
    const seconds = lastTime === null ? 0 : Math.min((now - lastTime) / 1000, .1);
    lastTime = now;
    advance(seconds);
    draw();
    if (running) frame = requestAnimationFrame(animate);
  }

  play.addEventListener('click', () => {
    if (phase === 'done') setup((trialIndex + 1) % trials.length);
    if (phase === 'ready') phase = 'meet';
    running = !running;
    lastTime = null;
    if (running && reducedMotion.matches) {
      // Preserve all three decisions and outcomes without playing a moving scene.
      while (phase !== 'done') advance(.1);
      draw();
    } else if (running) frame = requestAnimationFrame(animate);
    else cancelAnimationFrame(frame);
    present();
  });

  restart.addEventListener('click', () => { setup(0); present(); draw(); });
  figure.hidden = false;
  setup(0);
  present();
  draw();
  new ResizeObserver(draw).observe(figure);
  document.fonts.ready.then(draw);
})();
