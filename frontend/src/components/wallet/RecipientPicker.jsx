import { useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';

export default function RecipientPicker({ people, value, onChange }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const selected = people.find(person => person.id === value);
  const results = people.filter(person => (person.name + ' ' + person.email).toLowerCase().includes(query.toLowerCase()));
  return <div className={'recipient-picker' + (open ? ' is-open' : '')}>
    <button type="button" className="recipient-trigger" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(v => !v)}><span className="recipient-selected">{selected ? <><b>{selected.name}</b><small>{selected.email}</small></> : <span className="recipient-placeholder">Choose recipient</span>}</span><ChevronDown size={16} /></button>
    {open && <div className="recipient-menu"><div className="recipient-search"><Search size={14} /><input autoFocus placeholder="Search people…" value={query} onChange={e => setQuery(e.target.value)} /></div><div className="recipient-results" role="listbox">{results.map(person => <button type="button" role="option" aria-selected={person.id === value} className={'recipient-option' + (person.id === value ? ' selected' : '')} key={person.id} onClick={() => { onChange(person.id); setOpen(false); setQuery(''); }}><span className="recipient-avatar">{person.name?.[0]?.toUpperCase()}</span><span><b>{person.name}</b><small>{person.email}</small></span>{person.id === value && <Check size={15} />}</button>)}{!results.length && <p className="recipient-empty">No matching people</p>}</div></div>}
  </div>;
}
