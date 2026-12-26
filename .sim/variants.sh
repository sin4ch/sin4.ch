# make <name> <commit>: a copy of the site
make() { mkdir -p "$W/$1"; git archive "$2" | tar x -C "$W/$1"; }
LIVE=5ced910
make live $LIVE
make earlier bea551d
unstick() { python3 - "$W/$1/css/list.css" <<'P'
import sys,re
p=sys.argv[1]; s=open(p).read()
a=s.index('/* Sticks through'); b=s.index('.header,\n.footer {')
s=s[:a]+'.is-ios .stage { margin-top: var(--lead-in); }\n.is-ios .page { display: flow-root; }\n\n'+s[b:]
open(p,'w').write(s)
P
}
make plain $LIVE; unstick plain
make anim $LIVE; unstick anim
cat >> "$W/anim/css/list.css" <<'P'
@keyframes hold-lead-in { from { transform: translateY(calc(-1 * var(--lead-in))); } to { transform: none; } }
.is-ios .entries { animation: hold-lead-in linear both; animation-timeline: scroll(root); animation-range: 0px 64px; }
P
make snap $LIVE; unstick snap
cat >> "$W/snap/css/list.css" <<'P'
html.is-ios { scroll-snap-type: y mandatory; }
.is-ios .stage { scroll-snap-align: start; min-height: 100lvh; }
P
VARIANTS="live earlier plain anim snap"
