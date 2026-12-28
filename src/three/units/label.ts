import * as THREE from 'three';
import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { Nation, Regiment } from '../../game/types';
import { UNITS } from '../../game/units';
import { TEAM } from '../../ui/teamColors';

/** Reinforcements get long ids (`1-hussars-1712345678901`); abbreviate unless hovered/selected. */
const idHtml = (id: string) => {
  if (id.length <= 10) return `<span class="rg-id">${id}</span>`;
  const parts = id.split('-');
  const short = `${parts[0]}-${(parts[1] ?? '').slice(0, 4)}…${id.slice(-3)}`;
  return `<span class="rg-id rg-short">${short}</span><span class="rg-id rg-full">${id}</span>`;
};

/** The card over a regiment: its sign and id, how many men it has left, and what it can still do this turn. */
export class RegimentLabel {
  private obj: CSS2DObject;
  private el = document.createElement('div');
  private sig = '';
  private selected = false;
  private hovered = false;
  /** What became of it, once it is out of the battle. */
  private end: string | null = null;

  constructor(parent: THREE.Object3D, private nation: Nation, private glyph: string, private data: Regiment, onClick: (e: MouseEvent) => void) {
    this.el.className = 'rg-label';
    this.el.addEventListener('pointerdown', e => e.stopPropagation());
    this.el.addEventListener('click', e => { e.stopPropagation(); onClick(e); });
    this.obj = new CSS2DObject(this.el);
    this.obj.center.set(0.5, 1);
    parent.add(this.obj);
    this.draw();
  }

  update(data: Regiment) {
    this.data = data;
    this.draw();
  }

  select(selected: boolean, hovered: boolean) {
    this.selected = selected;
    this.hovered = hovered;
    this.draw();
  }

  /** The last word on it: routed, or sunk. */
  close(end: string) {
    this.end = end;
    this.draw();
  }

  place(x: number, y: number, z: number, visible: boolean) {
    this.obj.position.set(x, y, z);
    this.obj.visible = visible;
  }

  show(v: boolean) {
    this.el.style.display = v ? '' : 'none';
  }

  private draw() {
    const { data: d, el, selected, hovered, end } = this;
    const spent = d.mp <= 0 && d.hasAttacked;
    const sig = `${d.men}|${d.mp}|${d.maxMp}|${d.hasAttacked}|${d.isEntrenched}|${d.isBoxFormation}|${d.isPalisaded}|${selected}|${hovered}|${end}`;
    if (sig === this.sig) return;
    this.sig = sig;
    const pct = Math.round((d.men / d.maxMen) * 100);
    const status = [d.isEntrenched ? '⛨' : '', d.isBoxFormation ? '◻' : '', d.isPalisaded ? '⋔' : ''].join('');
    const mp = Math.max(0, Math.round(d.mp * 2) / 2);
    el.className = `rg-label${selected ? ' sel' : ''}${hovered ? ' hov' : ''}${spent ? ' spent' : ''}${end ? ' dead' : ''}`;
    el.style.setProperty('--team', TEAM[this.nation].hex);
    el.style.setProperty('--team-pale', TEAM[this.nation].onPale);
    el.innerHTML = end
      ? `<div class="rg-row"><span class="rg-id">${d.id}</span><span class="rg-st">${end}</span></div>`
      : `<div class="rg-row"><span class="rg-ico">${this.glyph}</span>${idHtml(d.id)}${status ? `<span class="rg-st">${status}</span>` : ''}</div>` +
        `<div class="rg-bar"><i style="width:${pct}%"></i></div>` +
        `<div class="rg-sub"><span>${d.men}</span><span>${mp}/${d.maxMp} MP${d.hasAttacked ? ' · fired' : ''}</span></div>`;
    el.title = `${d.name} — ${UNITS[d.type].label}`;
  }

  dispose() {
    this.obj.removeFromParent();
    this.el.remove();
  }
}
