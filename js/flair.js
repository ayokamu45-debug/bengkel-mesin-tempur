// What a player looks like next to their name: photo (or first letter) inside a border. p: { name, avatar, peak, border }
import { borderOf } from './border-list.js?v=1';
import { borderEl } from './border.js?v=1';

const PHOTO = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/;
const letter = (name) => ({ src: `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><text x="20" y="29" text-anchor="middle" font-family="monospace" font-weight="900" font-size="26" fill="#ffd36b">${(/[A-Za-z0-9]/.exec(name) || ['?'])[0].toUpperCase()}</text></svg>`)}`, bg: '#1b2c40' });
export const faceOf = (p) => (PHOTO.test(p.avatar || '') ? { src: p.avatar } : letter(p.name));
export const borderNow = (p) => Math.min(p.border ?? 99, borderOf(p.peak || 0)); // the chosen one, or the best one opened
export const badgeEl = (p, scale, off = 0) => borderEl(borderNow(p), faceOf(p), scale, off);
