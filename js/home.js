(() => {
  const COPY_WIDTH = 960;
  const LONGEST_DECODE_MS = 1000;
  const photos = [["001","d86b904663",1920,1280,241188],["002","c4b0633f70",1440,1920,129824],["003","c7a004d435",1440,1920,367278],["004","c1d60f9021",1440,1920,195896],["005","89f84d7b2a",960,1280,78710],["006","165cddf95a",1280,960,136156],["007","1dfd9eb84c",960,1280,88188],["008","59650ba20e",1440,1920,487784],["009","8423092932",1440,1920,472240],["010","a01733956a",1920,1280,112580],["011","e9fc6fdf2c",1440,1920,296192],["012","879a260e13",1440,1920,220656],["013","efa99a9394",1920,1440,176380],["014","4c09a21019",1440,1920,633860],["015","29d4fcd014",1440,1920,105072],["016","c3ecaf2947",1440,1920,179454],["017","72040a8803",1920,1440,146776],["018","af87171ee2",960,1280,137756],["019","f37ca5c3f3",1441,1920,135544],["020","4042a48244",1440,1920,395618],["021","6043f22fc8",1441,1920,428162],["022","34a2715038",1440,1920,291550],["023","44a8b649b3",1152,864,86328],["024","31ad3d2fec",1440,1920,257478],["025","192cff15d0",1440,1920,439188],["026","24ee2dbbdd",1440,1920,445014],["027","fd562f9d66",1440,1920,258342],["028","5dadae6f72",1440,1920,283018],["029","30400f635d",1920,1445,207580],["030","d3d42e648d",1445,1920,206856],["031","c4bd77d860",1440,1920,336052],["032","71b127ebe5",1920,1440,228760],["033","39399e11f4",1440,1920,103230],["034","4fb24bd367",1920,956,257162],["035","5e1abca8ea",1080,1920,300554],["036","903d97b5bd",1080,1920,206826],["037","3930071338",1440,1920,155596],["038","ba80aa77bb",900,1200,156908],["039","6ae1c095fc",1440,1920,308362],["040","36a3de3c40",1277,1920,121676],["041","bd7ba67ade",1562,1920,220282],["042","bee6afca27",1439,1920,93996],["043","babd0676b0",1920,1440,431454],["044","3f74e22d63",1920,1440,192304],["045","f8e17e6075",1440,1920,262574],["046","c46a516447",768,1024,87624],["047","8c14c74d7e",1920,1920,111900],["048","c8607f24b5",1440,1920,198414],["049","284bcbf4de",1920,1280,233336],["050","137dba9d6b",810,1080,74768],["051","08cd2a3fd3",1080,810,66446],["052","d65418f63e",810,1080,78910],["053","e3d93aaa9f",1440,1920,220872],["054","a7d75e7197",960,1280,149890],["055","9622fb7559",1440,1920,148430],["056","bf1d629354",1440,1920,348008],["057","46d5492497",1440,1920,410060],["058","dd60bd8fe6",1440,1920,87902],["059","f27d1fae5a",1440,1920,128540],["060","7bab988c26",1920,1440,115190],["061","e59d27bd97",1440,1920,103176],["062","05097f36f2",1920,1282,165360],["063","80fe7ba8fa",1440,1920,120544],["064","f3acaf4f8b",1440,1920,106254],["065","8766dec525",1440,1920,200670],["066","0e97501c5c",1440,1920,156746],["067","8cd92cb213",1440,1920,76032],["068","7cec919bd2",1081,1920,203030],["069","7bb89fc9b4",1081,1920,123398],["070","05decc945e",1080,1920,167804],["071","4cefa05e00",1081,1920,79144],["072","03df533ca2",1081,1920,105248],["073","4d251292fe",1920,1081,111354],["074","799b2d16fe",1081,1920,119054]].map(([id, file, width, height]) => ({
    id, width, height,
    url: `gallery/${file}.webp`,
    copy: width > COPY_WIDTH ? `gallery/${file}-${COPY_WIDTH}.webp` : null,
    title: `Gallery photo ${id}`
  }));
  const shuffle = (list) => {
    const result = [...list];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  };

  const order = shuffle(photos);
  const HOLD = tokens.ms('--time-hold');
  const FADE_OUT = tokens.ms('--time-out');
  const PAUSE = tokens.ms('--time-gap');
  const FADE_IN = tokens.ms('--time-in');
  const wait = (ms) => new Promise((resolve) => pages.after(ms, resolve));
  const onceNotPaused = () => wait(0);
  const decoded = (img) => Promise.race([img.decode().catch(() => {}), wait(LONGEST_DECODE_MS)]);
  const drawnHidden = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

  const smallestSharpFile = (item) => {
    const stage = getComputedStyle(document.querySelector('.stage'));
    const frameHeight = parseFloat(stage.height) * tokens.number('--photo-frame');
    const frameWidth = parseFloat(stage.width) - parseFloat(stage.paddingLeft) - parseFloat(stage.paddingRight);
    const shownWidth = Math.min(frameWidth, frameHeight * item.width / item.height, item.width);
    return item.copy && shownWidth * devicePixelRatio <= COPY_WIDTH ? item.copy : item.url;
  };

  const load = (item) => new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      decoded(img).then(() => resolve(img));
    };
    img.onerror = () => resolve(null);
    img.src = smallestSharpFile(item);
  });

  let index = 0;
  let nextPhoto = null;
  const loadNextPhoto = () => { nextPhoto ??= load(order[index]); };

  pages.setup('#photo', async function showPhotosOneAtATime({ signal }) {
    const photo = document.getElementById('photo');
    const pageLeft = new Promise((resolve) => signal.addEventListener('abort', resolve, { once: true }));
    const unlessLeft = (promise) => Promise.race([promise, pageLeft]);
    const holdThenFadeOut = async () => {
      await unlessLeft(wait(FADE_IN + HOLD));
      if (signal.aborted) return;
      photo.classList.remove('is-in');
      await unlessLeft(wait(FADE_OUT + PAUSE));
    };
    const wasLeftWhileShowing = photo.classList.contains('is-in');
    if (wasLeftWhileShowing) await holdThenFadeOut();
    while (!signal.aborted) {
      loadNextPhoto();
      const img = await unlessLeft(nextPhoto);
      if (signal.aborted) return;
      const item = order[index];
      index = (index + 1) % order.length;
      nextPhoto = null;
      loadNextPhoto();
      if (!img) {
        await unlessLeft(wait(PAUSE));
        continue;
      }

      photo.width = item.width;
      photo.height = item.height;
      photo.alt = item.title;
      photo.src = img.src;
      await unlessLeft(decoded(photo));
      await unlessLeft(drawnHidden());
      await unlessLeft(onceNotPaused());
      if (signal.aborted) return;
      photo.classList.add('is-in');
      await holdThenFadeOut();
    }
  }, { preload: loadNextPhoto });
})();
