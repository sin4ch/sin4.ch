import { join } from 'node:path';

const root = join(import.meta.dir, '..');
const read = (file) => Bun.file(join(root, file)).text();
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const MILESTONES = [
  { date: '2026-12-17', title: 'sin4.ch, redesigned', detail: 'Website', href: 'https://github.com/sin4ch/sin4.ch' },
  { date: '2026-06-11', title: 'One With AI 2026', detail: 'Event', place: 'Arthurite x AWS', photo: '05097f36f2' },
  { date: '2026-04-25', title: 'Café Cursor Lagos', detail: 'Event', href: 'https://luma.com/ngp1drm0', photo: '46d5492497' },
  { date: '2026-03~', title: 'AWS Community Builder, for a second year', detail: 'Milestone', href: 'https://builder.aws.com/community/@sin4ch' },
  { date: '2026-01-03', title: 'The first sin4.ch', detail: 'Website' },
  { date: '2025-09', title: 'GITEX Nigeria 2025', detail: 'Event', photo: 'c46a516447' },
  { date: '2025-07-19', title: 'API Conference Lagos 2025', detail: 'Event', href: 'https://lu.ma/ltp8u2bb', photo: 'd3d42e648d' },
  { date: '2025-03~', title: 'Became an AWS Community Builder', detail: 'Milestone', href: 'https://builder.aws.com/community/@sin4ch' },
  { date: '2024-10', title: 'Moonshot by TechCabal', detail: 'Event', href: 'https://www.linkedin.com/posts/osinachiokpara_october-was-amazing-who-am-i-kidding-activity-7257994792989560832-wO2U' },
  { date: '2024-09-28', title: 'AWS Community Day West Africa 2024', detail: 'Volunteer', href: 'https://www.meetup.com/aws-cloud-security-user-group-west-africa/events/299746477', photo: 'd86b904663' },
  { date: '2023-12-27', title: 'First repository on GitHub', detail: 'Milestone', href: 'https://github.com/sin4ch' },
  { date: '2023-01-28', title: 'TEDxUniversityofBenin', detail: 'First event ever', href: 'https://www.linkedin.com/posts/osinachiokpara_yesterday-was-probably-up-there-among-the-activity-7156958483416784896-TIks' },
];

const ROLES_NOT_ON_EXPERIENCE_PAGE = [
  { title: 'Founder &amp; Community Architect', org: 'The Cloud Crowd &amp; DevOps Conclave', from: '2024-01', to: '2024-12' },
  { title: 'Computer Engineering', org: 'University of Benin', from: '2019-03', to: '2024-04' },
];

const listItems = (html) => [...html.matchAll(/<li[ >].*?<\/li>/gs)].map(([li]) => li);
const attribute = (li, name) => li.match(new RegExp(`^<li[^>]* ${name}="([^"]*)"`))?.[1];
const textOf = (li, className) =>
  li.match(new RegExp(`<(a|span) class="${className}"[^>]*>(.*?)</\\1>`, 's'))?.[2].replace(/<svg.*?<\/svg>(&nbsp;)?/gs, '').replace(/<wbr>/g, '');
const linkOf = (li, className) => li.match(new RegExp(`<a class="${className}" href="([^"]*)"`))?.[1];
const monthNumber = (name) => String(MONTHS.indexOf(name) + 1).padStart(2, '0');

const yearSections = (html) =>
  [...html.matchAll(/<h2 class="entries-year">(\d{4})<\/h2>(.*?)<\/section>/gs)].map(([, year, body]) => ({ year, body }));

const talks = listItems(await read('speaking.html')).map((li) => ({
  kind: 'speaking',
  date: attribute(li, 'data-date'),
  title: textOf(li, 'talk-title'),
  href: linkOf(li, 'talk-title'),
  detail: textOf(li, 'talk-role'),
  place: textOf(li, 'talk-event'),
  photo: attribute(li, 'data-photo'),
}));

const articles = yearSections(await read('writing.html')).flatMap(({ year, body }) =>
  listItems(body).map((li) => {
    const [month, day] = textOf(li, 'writing-date').split(' ');
    return {
      kind: 'writing',
      date: `${year}-${monthNumber(month)}-${day.padStart(2, '0')}`,
      title: textOf(li, 'writing-title'),
      href: linkOf(li, 'writing-title'),
      detail: textOf(li, 'writing-tag'),
    };
  }));

const projects = listItems(await read('projects.html')).map((li) => ({
  kind: 'projects',
  date: attribute(li, 'data-date'),
  title: textOf(li, 'project-title'),
  href: linkOf(li, 'project-title'),
  detail: 'Project',
}));

const contributions = listItems(await read('opensource.html')).map((li) => ({
  kind: 'opensource',
  date: attribute(li, 'data-date'),
  title: textOf(li, 'oss-title'),
  href: linkOf(li, 'oss-title'),
  detail: 'Open Source',
  place: li.match(/github\.com\/([^/]+\/[^/]+)\//)[1].replace('/', '/<wbr>'),
}));

const roles = listItems(await read('experience.html')).map((li) => {
  const [from, to] = textOf(li, 'experience-duration').split(' - ').map((end) => {
    const [month, year] = end.split(' ');
    return year ? `${year}-${monthNumber(month)}` : '';
  });
  return {
    title: textOf(li, 'experience-role'),
    org: textOf(li, 'experience-org'),
    href: linkOf(li, 'experience-org'),
    logo: li.match(/<img class="experience-logo" src="([^"]*)"/)?.[1],
    from,
    to,
  };
}).concat(ROLES_NOT_ON_EXPERIENCE_PAGE).map((role) => ({ ...role, kind: 'experience', date: role.from }));

const sortKey = ({ kind, date }) => {
  const [year, month, day = kind === 'experience' ? '16' : '15'] = date.replace('~', '').split('-');
  return `${year}-${month}-${day}`;
};
const entries = [...MILESTONES.map((m) => ({ kind: 'milestone', ...m })), ...talks, ...articles, ...projects, ...contributions, ...roles]
  .sort((a, b) => sortKey(b).localeCompare(sortKey(a)));

const undated = entries.filter(({ date, title }) => !/^\d{4}-\d{2}(-\d{2}|~)?$/.test(date ?? '') || !title);
if (undated.length) throw new Error(`Needs a title and a date: ${JSON.stringify(undated)}`);

const SEPARATOR = ' <span class="sep">·</span> ';
const monthAndYear = (date) => `${MONTHS[date.slice(5, 7) - 1]} ${date.slice(0, 4)}`;
const shownDate = (date) => {
  if (date.endsWith('~')) return '';
  const [, month, day] = date.split('-');
  return `<time datetime="${date}">${MONTHS[month - 1]}${day ? ` ${Number(day)}` : ''}</time>`;
};
const link = (className, text, href) =>
  href ? `<a class="${className}" href="${href}" target="_blank" rel="noopener">${text}</a>` : `<span class="${className}">${text}</span>`;

const photoTag = async (name) => {
  const page = await read('gallery.html');
  const [, width, height] = page.match(new RegExp(`gallery/${name}[^>]*width="(\\d+)" height="(\\d+)"`));
  return `<img class="timeline-photo" src="gallery/${name}-480.webp" alt="" width="${width}" height="${height}" style="--photo-ratio: ${(width / height).toFixed(3)}" loading="lazy" decoding="async">`;
};

const roleItem = ({ title, org, href, logo, from, to }) => {
  const icon = logo ? `<img class="timeline-logo" src="${logo}" alt="" width="48" height="48" loading="lazy" decoding="async">` : `<span class="timeline-before-org">${SEPARATOR.trim()} </span>`;
  const duration = `${monthAndYear(from)} – ${to ? monthAndYear(to) : 'Present'}`;
  return `<li data-kind="experience" data-from="${from}" data-to="${to}"><div class="timeline-role"><span class="timeline-title">${title}</span> <span class="timeline-detail">${icon}${link('timeline-org', org, href)}${SEPARATOR}<span class="timeline-duration">${duration}</span></span></div></li>`;
};

const eventItem = async ({ kind, date, title, href, detail, place, photo }) => {
  const details = [shownDate(date), detail, place].filter(Boolean).join(SEPARATOR);
  return `<li data-kind="${kind}" data-date="${date}">${link('timeline-title', title, href)} <span class="timeline-detail">${details}</span>${photo ? await photoTag(photo) : ''}</li>`;
};

const newestYear = Number(entries[0].date.slice(0, 4));
const oldestYear = Number(entries.at(-1).date.slice(0, 4));
const sections = [];
for (let year = newestYear; year >= oldestYear; year--) {
  const items = await Promise.all(entries
    .filter(({ date }) => date.startsWith(String(year)))
    .map((entry) => (entry.kind === 'experience' ? roleItem(entry) : eventItem(entry))));
  const list = items.length ? `\n          <ul class="entries-list">\n            ${items.join('\n            ')}\n          </ul>` : '';
  sections.push(`        <section class="entries-group">\n          <h2 class="entries-year">${year}</h2>${list}\n        </section>\n`);
}

const page = await read('timeline.html');
const START = '<div class="entries timeline">\n';
const END = '      </div>\n      </div>\n    </main>';
const before = page.slice(0, page.indexOf(START) + START.length);
const after = page.slice(page.indexOf(END));
await Bun.write(join(root, 'timeline.html'), before + sections.join('') + after);
console.log(`${entries.length} entries, ${oldestYear} to ${newestYear}`);
