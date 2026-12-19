export function html(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]!);
}

export function sectionMarker(name: string, value: string) {
  return `<!--divinedance-${name}:start-->${value}<!--divinedance-${name}:end-->`;
}

export function replaceSection(template: string, name: string, value: string) {
  const opening = `<!--divinedance-${name}:start-->`;
  const closing = `<!--divinedance-${name}:end-->`;
  const start = template.indexOf(opening);
  const end = template.indexOf(closing, start + opening.length);
  if (start < 0 || end < 0) throw new Error(`Missing HTML section ${name}`);
  return template.slice(0, start) + value + template.slice(end + closing.length);
}
