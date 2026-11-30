import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import { toast } from 'react-toastify';
import { useTheme, getTheme } from '../../context/ThemeContext';
import {
  FaSave, FaMagic, FaSpinner, FaUndo, FaAmazon,
  FaBoxOpen, FaUpload, FaTimes, FaPlus, FaTrash,
  FaChevronDown, FaChevronUp, FaCopy, FaCheck,
} from 'react-icons/fa';
import ProductPreviewPanel from './ProductPreviewPanel';

/* ─── REUSABLE UI ───────────────────────────────────────────────────────── */
const FormGroup = ({ label, req, note, children, T }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
    <label style={{ fontSize: 10, color: T.t2, textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
      {label} {req && <span style={{ color: T.r }}>*</span>}
    </label>
    {children}
    {note && <div style={{ fontSize: 9, color: T.t3, fontFamily: 'monospace' }}>{note}</div>}
  </div>
);

const Checkbox = ({ label, name, checked, onChange, T }) => (
  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: 11, color: T.t, userSelect: 'none' }}>
    <input type="checkbox" name={name} checked={!!checked} onChange={onChange}
      style={{ accentColor: T.c, width: 14, height: 14, cursor: 'pointer' }} />
    {label}
  </label>
);

/* ─── CATEGORY TREE SELECTOR ───────────────────────────────────────────── */
const CategoryTreeSelector = ({ categories = [], value, onChange, T }) => {
  const [open, setOpen]         = useState(false);
  const [search, setSearch]     = useState('');
  const [expanded, setExpanded] = useState({});
  const wrapperRef = useRef(null);
  const searchRef  = useRef(null);

  useEffect(() => {
    const h = (e) => { if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  useEffect(() => { if (open && searchRef.current) searchRef.current.focus(); }, [open]);

  const tree = useMemo(() => {
    const map = {}; const roots = [];
    categories.forEach(c => { map[c.id] = { ...c, children: [] }; });
    categories.forEach(c => {
      if (c.parentId && c.parentId !== 0 && map[c.parentId]) map[c.parentId].children.push(map[c.id]);
      else roots.push(map[c.id]);
    });
    return roots;
  }, [categories]);

  const matchesSearch = (node, q) => {
    if (!q) return true;
    if (node.name.toLowerCase().includes(q.toLowerCase())) return true;
    return node.children?.some(child => matchesSearch(child, q));
  };

  const selectedName = useMemo(() => {
    const found = categories.find(c => c.id?.toString() === value?.toString());
    return found ? found.name : '';
  }, [categories, value]);

  const toggleExpand = (id, e) => { e.stopPropagation(); setExpanded(prev => ({ ...prev, [id]: !prev[id] })); };
  const handleSelect = (node) => { onChange(node.id.toString()); setOpen(false); setSearch(''); };

  useEffect(() => {
    if (search) { const ids = {}; categories.forEach(c => { ids[c.id] = true; }); setExpanded(ids); }
  }, [search, categories]);

  const TreeNode = ({ node, depth = 0 }) => {
    const hasChildren = node.children?.length > 0;
    const isExpanded  = expanded[node.id] ?? (depth === 0);
    const isSelected  = value?.toString() === node.id?.toString();
    if (!matchesSearch(node, search)) return null;
    return (
      <div>
        <div className={`cat-tree-node ${isSelected ? 'cat-selected' : ''}`}
          style={{ paddingLeft: `${depth * 18 + 10}px` }} onClick={() => handleSelect(node)}>
          {depth > 0 && <span className="cat-branch">├──</span>}
          <span className={`cat-expand ${!hasChildren ? 'cat-leaf' : ''}`}
            onClick={hasChildren ? (e) => toggleExpand(node.id, e) : undefined}>
            {hasChildren ? <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor">
              {isExpanded ? <polygon points="0,2 10,2 5,8" /> : <polygon points="2,0 8,5 2,10" />}
            </svg> : null}
          </span>
          <span className={`cat-checkbox ${isSelected ? 'cat-checked' : ''}`}>
            {isSelected && <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="#000" strokeWidth="2"><polyline points="1.5,5 4,7.5 8.5,2.5" /></svg>}
          </span>
          <span className="cat-folder-icon">
            {hasChildren
              ? <svg width="16" height="14" viewBox="0 0 16 14" fill={isExpanded ? T.a : T.t3}><path d="M0 2.5C0 1.12 1.12 0 2.5 0H5.5L7 2H13.5C14.88 2 16 3.12 16 4.5V11.5C16 12.88 14.88 14 13.5 14H2.5C1.12 14 0 12.88 0 11.5V2.5Z" /></svg>
              : <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke={T.t3} strokeWidth="1.2"><rect x="1" y="1" width="12" height="12" rx="1.5" /><line x1="1" y1="4" x2="13" y2="4" /></svg>}
          </span>
          <span className="cat-node-name">{node.name}</span>
        </div>
        {hasChildren && isExpanded && <div>{node.children.map(child => <TreeNode key={child.id} node={child} depth={depth + 1} />)}</div>}
      </div>
    );
  };

  return (
    <>
      <style>{`
        .cat-wrapper{position:relative;font-family:'Space Grotesk',system-ui,sans-serif;font-size:12px;width:100%}
        .cat-trigger{width:100%;padding:8px 12px;border:1px solid ${T.b2};border-radius:6px;background:${T.bg3};cursor:pointer;display:flex;align-items:center;justify-content:space-between;color:${T.t};min-height:36px;transition:border-color .15s}
        .cat-trigger:hover{border-color:${T.c}}
        .cat-trigger.is-open{border-color:${T.c};box-shadow:0 0 0 3px ${T.c}22}
        .cat-placeholder{color:${T.t3}}
        .cat-dropdown{position:absolute;top:calc(100% + 4px);left:0;right:0;z-index:1050;background:${T.s};border:1px solid ${T.b};border-radius:6px;box-shadow:0 8px 24px rgba(0,0,0,.3);max-height:320px;display:flex;flex-direction:column}
        .cat-search{padding:10px 12px;border:none;border-bottom:1px solid ${T.b};outline:none;font-size:12px;color:${T.t};background:${T.bg2};border-radius:6px 6px 0 0;font-family:inherit}
        .cat-search::placeholder{color:${T.t3}}
        .cat-tree-scroll{overflow-y:auto;flex:1;padding:6px 0}
        .cat-tree-node{display:flex;align-items:center;gap:6px;padding:6px 10px;cursor:pointer;border-radius:4px;margin:1px 6px;transition:background .1s;color:${T.t2};user-select:none}
        .cat-tree-node:hover{background:${T.bg3};color:${T.t}}
        .cat-tree-node.cat-selected{background:${T.c}15;color:${T.c};font-weight:600}
        .cat-branch{font-family:monospace;color:${T.b2};font-size:11px;margin-right:2px}
        .cat-expand{width:14px;height:14px;display:flex;align-items:center;justify-content:center;color:${T.t3};flex-shrink:0;border-radius:2px}
        .cat-expand:hover{background:${T.b2};color:${T.t}}
        .cat-leaf{cursor:default;pointer-events:none}
        .cat-checkbox{width:14px;height:14px;border:1.5px solid ${T.t3};border-radius:3px;flex-shrink:0;display:flex;align-items:center;justify-content:center;background:${T.bg2}}
        .cat-checkbox.cat-checked{background:${T.c};border-color:${T.c}}
        .cat-folder-icon{display:flex;align-items:center;flex-shrink:0}
        .cat-node-name{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .cat-empty{padding:16px;text-align:center;color:${T.t3};font-size:12px}
        .cat-tree-scroll::-webkit-scrollbar{width:4px}
        .cat-tree-scroll::-webkit-scrollbar-thumb{background:${T.b2};border-radius:10px}
      `}</style>
      <div className="cat-wrapper" ref={wrapperRef}>
        <div className={`cat-trigger ${open ? 'is-open' : ''}`} onClick={() => setOpen(p => !p)}>
          <span className={selectedName ? '' : 'cat-placeholder'}>{selectedName || '-- Select Category --'}</span>
          <svg width="10" height="6" viewBox="0 0 10 6" fill={T.t3} style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }}>
            <path d="M0 0L5 6L10 0H0Z" />
          </svg>
        </div>
        {open && (
          <div className="cat-dropdown">
            <input ref={searchRef} className="cat-search" placeholder="Search categories..."
              value={search} onChange={e => setSearch(e.target.value)} onClick={e => e.stopPropagation()} />
            <div className="cat-tree-scroll">
              {tree.length === 0 ? <div className="cat-empty">No categories available</div>
                : tree.every(n => !matchesSearch(n, search)) ? <div className="cat-empty">No results for "{search}"</div>
                : tree.map(node => <TreeNode key={node.id} node={node} depth={0} />)}
            </div>
          </div>
        )}
      </div>
    </>
  );
};

/* ─── PLATFORM CARD ─────────────────────────────────────────────────────── */
const PlatformCard = ({ id, label, icon, color, locked, selected, onToggle, T }) => (
  <div onClick={() => !locked && onToggle(id)} style={{
    cursor: locked ? 'default' : 'pointer',
    borderColor: selected ? color : T.b2, background: selected ? `${color}12` : T.bg3,
    borderWidth: 2, borderStyle: 'solid', borderRadius: 10,
    minWidth: 140, padding: '12px 14px', userSelect: 'none',
    transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: '10px',
  }}>
    <div style={{ fontSize: 20, color: selected ? color : T.t3, flexShrink: 0 }}>{icon}</div>
    <div style={{ flex: 1 }}>
      <div style={{ fontWeight: 700, fontSize: 12, color: selected ? T.t : T.t3 }}>{label}</div>
      {locked  && <div style={{ fontSize: 9, color: T.g,    fontWeight: 600, fontFamily: 'monospace' }}>✓ DEFAULT</div>}
      {!locked && <div style={{ fontSize: 9, color: selected ? color : T.t3, fontFamily: 'monospace' }}>{selected ? 'ACTIVE' : 'OPTIONAL'}</div>}
    </div>
    {selected && !locked && <span style={{ background: color, color: '#000', borderRadius: 4, fontSize: 9, padding: '2px 6px', fontWeight: 700, fontFamily: 'monospace' }}>ON</span>}
    {locked   && <span style={{ background: T.g,   color: '#000', borderRadius: 4, fontSize: 9, padding: '2px 6px', fontWeight: 700, fontFamily: 'monospace' }}>ON</span>}
  </div>
);

/* ═══════════════════════════════════════════════════════════════════════════
   ATTRIBUTE SYSTEM — matches PHP Attributes tab behavior exactly.

   PHP flow:
   1. Admin defines global attributes (e.g. "Color", "Size", "Material")
      each with possible values (e.g. Color → [Red, Blue, Green])
   2. Seller picks attributes from a searchable select → values shown
   3. Seller checks "Use for variation" on attributes → variant matrix generated
   4. Save Attributes → variant combinations are auto-generated
   5. Each variant row has: price, special_price, weight, h/b/l, sku, stock, availability

   We replicate this entirely in React with:
   - A set of pre-defined attribute definitions (simulating the global admin list)
   - Dynamic attribute addition/removal with custom value entry
   - "Used for variation" toggle per attribute
   - Auto-generated variant matrix (cartesian product of checked attributes)
   - Per-variant price/stock/sku editing with bulk-fill shortcuts
══════════════════════════════════════════════════════════════════════════════ */

// Pre-defined attribute library (simulates admin-configured attributes)
const ATTRIBUTE_LIBRARY = {
  'Color':     { values: ['Red', 'Blue', 'Green', 'Black', 'White', 'Yellow', 'Pink', 'Purple', 'Orange', 'Grey', 'Navy', 'Maroon', 'Beige', 'Brown'] },
  'Size':      { values: ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', '28', '30', '32', '34', '36', '38', '40', '42'] },
  'Material':  { values: ['Cotton', 'Polyester', 'Silk', 'Wool', 'Linen', 'Leather', 'Denim', 'Synthetic', 'Bamboo', 'Nylon'] },
  'Storage':   { values: ['16GB', '32GB', '64GB', '128GB', '256GB', '512GB', '1TB'] },
  'RAM':       { values: ['2GB', '4GB', '6GB', '8GB', '12GB', '16GB', '32GB'] },
  'Weight':    { values: ['100g', '250g', '500g', '1kg', '2kg', '5kg', '10kg'] },
  'Pack Size': { values: ['1 Pack', '2 Pack', '3 Pack', '5 Pack', '6 Pack', '10 Pack', '12 Pack'] },
  'Flavor':    { values: ['Chocolate', 'Vanilla', 'Strawberry', 'Mango', 'Mint', 'Coffee', 'Caramel'] },
  'Finish':    { values: ['Matte', 'Glossy', 'Satin', 'Metallic', 'Textured'] },
  'Pattern':   { values: ['Solid', 'Striped', 'Checked', 'Floral', 'Printed', 'Embroidered'] },
};

// Generate cartesian product of arrays
function cartesian(arrays) {
  if (arrays.length === 0) return [[]];
  const [first, ...rest] = arrays;
  const restProduct = cartesian(rest);
  return first.flatMap(v => restProduct.map(r => [v, ...r]));
}

/**
 * AttributeManager — full PHP-parity attribute + variant system
 */
const AttributeManager = ({ attributes, onAttributesChange, variants, onVariantsChange, T, basePrice = '' }) => {
  const [newAttrName, setNewAttrName]   = useState('');
  const [attrSearch,  setAttrSearch]    = useState('');
  const [showLibrary, setShowLibrary]   = useState(false);
  const [newValueInput, setNewValueInput] = useState({}); // attrId → string
  const [bulkPrice, setBulkPrice]        = useState('');
  const [bulkStock, setBulkStock]        = useState('');
  const [expandedVariant, setExpandedVariant] = useState(null);
  const libRef = useRef(null);

  useEffect(() => {
    const h = (e) => { if (libRef.current && !libRef.current.contains(e.target)) setShowLibrary(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  // Regenerate variant matrix when "use for variation" attributes change
  const regenerateVariants = useCallback((attrs) => {
    const variationAttrs = attrs.filter(a => a.useForVariation && a.selectedValues.length > 0);
    if (variationAttrs.length === 0) {
      onVariantsChange([]);
      return;
    }
    const combos = cartesian(variationAttrs.map(a => a.selectedValues));
    const attrNames = variationAttrs.map(a => a.name);

    onVariantsChange(prev => {
      // Build a map of existing variants by combo key to preserve edits
      const existingMap = {};
      prev.forEach(v => { existingMap[v.comboKey] = v; });

      return combos.map((combo, idx) => {
        const comboKey = combo.join('|');
        const label    = combo.join(' / ');
        const attrValues = {};
        attrNames.forEach((n, i) => { attrValues[n] = combo[i]; });

        const existing = existingMap[comboKey];
        return existing
          ? { ...existing, label, attrValues }
          : {
              id:           `var_${Date.now()}_${idx}`,
              comboKey,
              label,
              attrValues,
              price:        basePrice || '',
              specialPrice: '',
              sku:          '',
              stock:        '',
              weight:       '',
              height:       '',
              breadth:      '',
              length:       '',
              availability: '1',
              status:       '1',
            };
      });
    });
  }, [onVariantsChange, basePrice]);

  const addAttributeFromLibrary = (name) => {
    if (attributes.find(a => a.name === name)) {
      toast.warn(`Attribute "${name}" already added.`);
      setShowLibrary(false);
      return;
    }
    const newAttr = {
      id:             `attr_${Date.now()}`,
      name,
      values:         [...ATTRIBUTE_LIBRARY[name].values],
      selectedValues: [],
      useForVariation:false,
      isExpanded:     true,
    };
    const updated = [...attributes, newAttr];
    onAttributesChange(updated);
    setShowLibrary(false);
    setAttrSearch('');
  };

  const addCustomAttribute = () => {
    const name = newAttrName.trim();
    if (!name) return;
    if (attributes.find(a => a.name.toLowerCase() === name.toLowerCase())) {
      toast.warn(`Attribute "${name}" already exists.`);
      return;
    }
    const newAttr = {
      id:             `attr_${Date.now()}`,
      name,
      values:         [],
      selectedValues: [],
      useForVariation:false,
      isExpanded:     true,
    };
    const updated = [...attributes, newAttr];
    onAttributesChange(updated);
    setNewAttrName('');
  };

  const removeAttribute = (attrId) => {
    const updated = attributes.filter(a => a.id !== attrId);
    onAttributesChange(updated);
    regenerateVariants(updated);
  };

  const toggleValue = (attrId, value) => {
    const updated = attributes.map(a => {
      if (a.id !== attrId) return a;
      const sel = a.selectedValues.includes(value)
        ? a.selectedValues.filter(v => v !== value)
        : [...a.selectedValues, value];
      return { ...a, selectedValues: sel };
    });
    onAttributesChange(updated);
    regenerateVariants(updated);
  };

  const toggleUseForVariation = (attrId) => {
    const updated = attributes.map(a =>
      a.id === attrId ? { ...a, useForVariation: !a.useForVariation } : a
    );
    onAttributesChange(updated);
    regenerateVariants(updated);
  };

  const toggleExpand = (attrId) => {
    onAttributesChange(attributes.map(a =>
      a.id === attrId ? { ...a, isExpanded: !a.isExpanded } : a
    ));
  };

  const addCustomValue = (attrId) => {
    const val = (newValueInput[attrId] || '').trim();
    if (!val) return;
    const updated = attributes.map(a => {
      if (a.id !== attrId) return a;
      if (a.values.includes(val)) { toast.warn(`Value "${val}" already exists.`); return a; }
      return { ...a, values: [...a.values, val] };
    });
    onAttributesChange(updated);
    setNewValueInput(p => ({ ...p, [attrId]: '' }));
  };

  const updateVariant = (varId, field, value) => {
    onVariantsChange(prev =>
      prev.map(v => v.id === varId ? { ...v, [field]: value } : v)
    );
  };

  const applyBulkPrice = () => {
    if (!bulkPrice) return;
    onVariantsChange(prev => prev.map(v => ({ ...v, price: bulkPrice })));
    toast.success(`Price ₹${bulkPrice} applied to all variants`);
  };

  const applyBulkStock = () => {
    if (!bulkStock) return;
    onVariantsChange(prev => prev.map(v => ({ ...v, stock: bulkStock })));
    toast.success(`Stock ${bulkStock} applied to all variants`);
  };

  const filteredLibrary = Object.keys(ATTRIBUTE_LIBRARY).filter(
    name => name.toLowerCase().includes(attrSearch.toLowerCase()) && !attributes.find(a => a.name === name)
  );

  const ss = (styles) => ({ ...styles });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

      {/* ── STEP 1: Add Attributes ── */}
      <div style={{ background: T.bg2, border: `1px solid ${T.b}`, borderRadius: 8, overflow: 'hidden' }}>
        <div style={{ padding: '12px 16px', borderBottom: `1px solid ${T.b}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: T.t, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Step 1 — Add Attributes
          </div>
          <div style={{ fontSize: 10, color: T.t3, fontFamily: 'monospace' }}>
            {attributes.length} attribute{attributes.length !== 1 ? 's' : ''} added
          </div>
        </div>
        <div style={{ padding: '12px 16px', display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          {/* Library picker */}
          <div style={{ position: 'relative' }} ref={libRef}>
            <button type="button"
              onClick={() => setShowLibrary(p => !p)}
              style={{
                display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px',
                background: showLibrary ? T.c : `${T.c}15`, border: `1px solid ${T.c}50`,
                color: showLibrary ? '#000' : T.c, borderRadius: 6, fontSize: 11, fontWeight: 700,
                cursor: 'pointer', fontFamily: 'inherit', transition: 'all .15s',
              }}>
              <FaPlus size={10} /> Add Attribute {showLibrary ? <FaChevronUp size={9} /> : <FaChevronDown size={9} />}
            </button>
            {showLibrary && (
              <div style={{
                position: 'absolute', top: 'calc(100% + 4px)', left: 0, zIndex: 200,
                background: T.s, border: `1px solid ${T.b}`, borderRadius: 8,
                boxShadow: '0 8px 24px rgba(0,0,0,.25)', width: 220, overflow: 'hidden',
              }}>
                <input
                  value={attrSearch} onChange={e => setAttrSearch(e.target.value)}
                  placeholder="Search attributes..."
                  style={{
                    width: '100%', padding: '8px 12px', border: 'none',
                    borderBottom: `1px solid ${T.b}`, outline: 'none',
                    fontSize: 11, color: T.t, background: T.bg2, fontFamily: 'inherit', boxSizing: 'border-box',
                  }}
                />
                <div style={{ maxHeight: 200, overflowY: 'auto', padding: '4px 0' }}>
                  {filteredLibrary.length === 0
                    ? <div style={{ padding: '10px 12px', fontSize: 11, color: T.t3 }}>No more attributes</div>
                    : filteredLibrary.map(name => (
                      <div key={name} onClick={() => addAttributeFromLibrary(name)}
                        style={{
                          padding: '8px 14px', fontSize: 11, color: T.t, cursor: 'pointer',
                          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                          transition: 'background .1s',
                        }}
                        onMouseEnter={e => e.currentTarget.style.background = T.bg3}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        <span>{name}</span>
                        <span style={{ fontSize: 9, color: T.t3, fontFamily: 'monospace' }}>
                          {ATTRIBUTE_LIBRARY[name].values.length} values
                        </span>
                      </div>
                    ))
                  }
                </div>
                {/* Custom attribute input */}
                <div style={{ borderTop: `1px solid ${T.b}`, padding: '8px 10px', display: 'flex', gap: 6 }}>
                  <input
                    value={newAttrName} onChange={e => setNewAttrName(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') { addCustomAttribute(); setShowLibrary(false); } }}
                    placeholder="Custom attribute name..."
                    style={{
                      flex: 1, padding: '6px 8px', border: `1px solid ${T.b2}`, borderRadius: 4,
                      outline: 'none', fontSize: 11, color: T.t, background: T.bg3, fontFamily: 'inherit',
                    }}
                  />
                  <button type="button" onClick={() => { addCustomAttribute(); setShowLibrary(false); }}
                    style={{ padding: '6px 10px', background: T.c, border: 'none', borderRadius: 4, color: '#000', fontSize: 11, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                    Add
                  </button>
                </div>
              </div>
            )}
          </div>

          {attributes.length > 0 && (
            <div style={{ fontSize: 10, color: T.t3, alignSelf: 'center', fontFamily: 'monospace' }}>
              Check values → toggle "Use for variation" → variants auto-generate below
            </div>
          )}
        </div>

        {/* ── Attribute rows ── */}
        {attributes.length === 0 ? (
          <div style={{ padding: '20px', textAlign: 'center', color: T.t3, fontSize: 12 }}>
            No attributes added yet. Click "Add Attribute" to start.
          </div>
        ) : (
          <div style={{ borderTop: `1px solid ${T.b}` }}>
            {attributes.map(attr => (
              <div key={attr.id} style={{ borderBottom: `1px solid ${T.b}` }}>
                {/* Attribute header */}
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 10, padding: '10px 16px',
                  background: T.bg3, cursor: 'pointer',
                }} onClick={() => toggleExpand(attr.id)}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: T.t, flex: 1 }}>{attr.name}</span>

                  {/* Selected values count badge */}
                  {attr.selectedValues.length > 0 && (
                    <span style={{
                      background: `${T.c}20`, color: T.c, fontSize: 9, fontWeight: 700,
                      padding: '2px 8px', borderRadius: 10, fontFamily: 'monospace',
                    }}>
                      {attr.selectedValues.length} selected
                    </span>
                  )}

                  {/* Use for variation toggle */}
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 10, color: attr.useForVariation ? T.c : T.t3, fontWeight: 600 }}
                    onClick={e => e.stopPropagation()}>
                    <input type="checkbox" checked={attr.useForVariation}
                      onChange={() => toggleUseForVariation(attr.id)}
                      style={{ accentColor: T.c, width: 13, height: 13 }} />
                    Use for variation
                  </label>

                  {/* Expand / delete */}
                  <button type="button" onClick={e => { e.stopPropagation(); toggleExpand(attr.id); }}
                    style={{ background: 'none', border: 'none', color: T.t3, cursor: 'pointer', padding: 4 }}>
                    {attr.isExpanded ? <FaChevronUp size={10} /> : <FaChevronDown size={10} />}
                  </button>
                  <button type="button" onClick={e => { e.stopPropagation(); removeAttribute(attr.id); }}
                    style={{ background: 'none', border: 'none', color: T.r, cursor: 'pointer', padding: 4 }}>
                    <FaTrash size={10} />
                  </button>
                </div>

                {/* Values */}
                {attr.isExpanded && (
                  <div style={{ padding: '12px 16px', background: T.bg }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                      {attr.values.map(val => {
                        const checked = attr.selectedValues.includes(val);
                        return (
                          <button key={val} type="button"
                            onClick={() => toggleValue(attr.id, val)}
                            style={{
                              padding: '5px 12px', fontSize: 11, borderRadius: 20, cursor: 'pointer',
                              fontWeight: checked ? 700 : 500, fontFamily: 'inherit', transition: 'all .15s',
                              background: checked ? T.c : T.bg3,
                              color: checked ? '#000' : T.t2,
                              border: `1.5px solid ${checked ? T.c : T.b2}`,
                            }}>
                            {checked && <FaCheck size={8} style={{ marginRight: 4 }} />}
                            {val}
                          </button>
                        );
                      })}
                    </div>
                    {/* Add custom value */}
                    <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                      <input
                        value={newValueInput[attr.id] || ''}
                        onChange={e => setNewValueInput(p => ({ ...p, [attr.id]: e.target.value }))}
                        onKeyDown={e => { if (e.key === 'Enter') addCustomValue(attr.id); }}
                        placeholder={`Add custom ${attr.name.toLowerCase()} value...`}
                        style={{
                          flex: 1, padding: '6px 10px', border: `1px solid ${T.b2}`, borderRadius: 6,
                          outline: 'none', fontSize: 11, color: T.t, background: T.bg3, fontFamily: 'inherit',
                          maxWidth: 260,
                        }}
                      />
                      <button type="button" onClick={() => addCustomValue(attr.id)}
                        style={{
                          padding: '6px 12px', background: `${T.c}20`, border: `1px solid ${T.c}50`,
                          borderRadius: 6, color: T.c, fontSize: 11, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
                        }}>
                        + Add
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── STEP 2: Variant Matrix ── */}
      {variants.length > 0 && (
        <div style={{ background: T.bg2, border: `1px solid ${T.b}`, borderRadius: 8, overflow: 'hidden' }}>
          <div style={{ padding: '12px 16px', borderBottom: `1px solid ${T.b}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: T.t, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Step 2 — Configure Variants
              </div>
              <div style={{ fontSize: 10, color: T.t3, fontFamily: 'monospace', marginTop: 2 }}>
                {variants.length} variant{variants.length !== 1 ? 's' : ''} · Set price & stock for each combination
              </div>
            </div>
            {/* Bulk fill */}
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                <span style={{ fontSize: 10, color: T.t3 }}>Bulk Price:</span>
                <input type="number" value={bulkPrice} onChange={e => setBulkPrice(e.target.value)}
                  placeholder="₹" style={{ width: 70, padding: '4px 8px', border: `1px solid ${T.b2}`, borderRadius: 4, fontSize: 11, color: T.t, background: T.bg3, fontFamily: 'inherit', outline: 'none' }} />
                <button type="button" onClick={applyBulkPrice}
                  style={{ padding: '4px 8px', background: `${T.g}20`, border: `1px solid ${T.g}50`, borderRadius: 4, color: T.g, fontSize: 10, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                  Apply All
                </button>
              </div>
              <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                <span style={{ fontSize: 10, color: T.t3 }}>Bulk Stock:</span>
                <input type="number" value={bulkStock} onChange={e => setBulkStock(e.target.value)}
                  placeholder="qty" style={{ width: 60, padding: '4px 8px', border: `1px solid ${T.b2}`, borderRadius: 4, fontSize: 11, color: T.t, background: T.bg3, fontFamily: 'inherit', outline: 'none' }} />
                <button type="button" onClick={applyBulkStock}
                  style={{ padding: '4px 8px', background: `${T.g}20`, border: `1px solid ${T.g}50`, borderRadius: 4, color: T.g, fontSize: 10, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                  Apply All
                </button>
              </div>
            </div>
          </div>

          {/* Variant table */}
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
              <thead>
                <tr style={{ background: T.bg3 }}>
                  <th style={{ padding: '8px 12px', textAlign: 'left', color: T.t2, fontWeight: 600, fontSize: 10, textTransform: 'uppercase', borderBottom: `1px solid ${T.b}`, whiteSpace: 'nowrap' }}>
                    Variant
                  </th>
                  <th style={{ padding: '8px 10px', textAlign: 'center', color: T.t2, fontWeight: 600, fontSize: 10, textTransform: 'uppercase', borderBottom: `1px solid ${T.b}`, whiteSpace: 'nowrap' }}>
                    Price (₹) *
                  </th>
                  <th style={{ padding: '8px 10px', textAlign: 'center', color: T.t2, fontWeight: 600, fontSize: 10, textTransform: 'uppercase', borderBottom: `1px solid ${T.b}`, whiteSpace: 'nowrap' }}>
                    Special Price
                  </th>
                  <th style={{ padding: '8px 10px', textAlign: 'center', color: T.t2, fontWeight: 600, fontSize: 10, textTransform: 'uppercase', borderBottom: `1px solid ${T.b}`, whiteSpace: 'nowrap' }}>
                    Stock
                  </th>
                  <th style={{ padding: '8px 10px', textAlign: 'center', color: T.t2, fontWeight: 600, fontSize: 10, textTransform: 'uppercase', borderBottom: `1px solid ${T.b}`, whiteSpace: 'nowrap' }}>
                    SKU
                  </th>
                  <th style={{ padding: '8px 10px', textAlign: 'center', color: T.t2, fontWeight: 600, fontSize: 10, textTransform: 'uppercase', borderBottom: `1px solid ${T.b}`, whiteSpace: 'nowrap' }}>
                    Status
                  </th>
                  <th style={{ padding: '8px 10px', textAlign: 'center', color: T.t2, fontWeight: 600, fontSize: 10, textTransform: 'uppercase', borderBottom: `1px solid ${T.b}`, whiteSpace: 'nowrap' }}>
                    Dimensions
                  </th>
                </tr>
              </thead>
              <tbody>
                {variants.map((v, idx) => (
                  <tr key={v.id} style={{ background: idx % 2 === 0 ? T.bg : T.bg2, transition: 'background .1s' }}>
                    {/* Variant label */}
                    <td style={{ padding: '8px 12px', borderBottom: `1px solid ${T.b}`, whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <span style={{ fontWeight: 700, color: T.t }}>{v.label}</span>
                        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                          {Object.entries(v.attrValues).map(([k, val]) => (
                            <span key={k} style={{
                              fontSize: 9, background: `${T.c}15`, color: T.c,
                              padding: '1px 6px', borderRadius: 8, fontWeight: 600,
                            }}>{k}: {val}</span>
                          ))}
                        </div>
                      </div>
                    </td>
                    {/* Price */}
                    <td style={{ padding: '6px 8px', borderBottom: `1px solid ${T.b}` }}>
                      <input type="number" value={v.price}
                        onChange={e => updateVariant(v.id, 'price', e.target.value)}
                        placeholder="0.00" step="0.01" min="0"
                        style={{ width: 80, padding: '5px 8px', border: `1px solid ${!v.price ? T.r+'80' : T.b2}`, borderRadius: 4, fontSize: 11, color: T.t, background: T.bg3, fontFamily: 'inherit', outline: 'none', textAlign: 'right' }} />
                    </td>
                    {/* Special Price */}
                    <td style={{ padding: '6px 8px', borderBottom: `1px solid ${T.b}` }}>
                      <input type="number" value={v.specialPrice}
                        onChange={e => updateVariant(v.id, 'specialPrice', e.target.value)}
                        placeholder="—" step="0.01" min="0"
                        style={{ width: 80, padding: '5px 8px', border: `1px solid ${T.b2}`, borderRadius: 4, fontSize: 11, color: T.t, background: T.bg3, fontFamily: 'inherit', outline: 'none', textAlign: 'right' }} />
                    </td>
                    {/* Stock */}
                    <td style={{ padding: '6px 8px', borderBottom: `1px solid ${T.b}` }}>
                      <input type="number" value={v.stock}
                        onChange={e => updateVariant(v.id, 'stock', e.target.value)}
                        placeholder="0" min="0"
                        style={{ width: 65, padding: '5px 8px', border: `1px solid ${T.b2}`, borderRadius: 4, fontSize: 11, color: T.t, background: T.bg3, fontFamily: 'inherit', outline: 'none', textAlign: 'center' }} />
                    </td>
                    {/* SKU */}
                    <td style={{ padding: '6px 8px', borderBottom: `1px solid ${T.b}` }}>
                      <input type="text" value={v.sku}
                        onChange={e => updateVariant(v.id, 'sku', e.target.value)}
                        placeholder="auto"
                        style={{ width: 90, padding: '5px 8px', border: `1px solid ${T.b2}`, borderRadius: 4, fontSize: 10, color: T.t, background: T.bg3, fontFamily: 'monospace', outline: 'none' }} />
                    </td>
                    {/* Status */}
                    <td style={{ padding: '6px 8px', borderBottom: `1px solid ${T.b}`, textAlign: 'center' }}>
                      <select value={v.status}
                        onChange={e => updateVariant(v.id, 'status', e.target.value)}
                        style={{ padding: '4px 6px', border: `1px solid ${T.b2}`, borderRadius: 4, fontSize: 10, color: v.status === '1' ? T.g : T.r, background: T.bg3, fontFamily: 'inherit', outline: 'none', cursor: 'pointer' }}>
                        <option value="1">Active</option>
                        <option value="0">Inactive</option>
                      </select>
                    </td>
                    {/* Dimensions (collapsible) */}
                    <td style={{ padding: '6px 8px', borderBottom: `1px solid ${T.b}`, textAlign: 'center' }}>
                      <button type="button"
                        onClick={() => setExpandedVariant(expandedVariant === v.id ? null : v.id)}
                        style={{ padding: '4px 8px', background: 'transparent', border: `1px solid ${T.b2}`, borderRadius: 4, color: T.t3, fontSize: 10, cursor: 'pointer', fontFamily: 'inherit' }}>
                        {expandedVariant === v.id ? '▲ Hide' : '▼ Edit'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Expanded dimension editor */}
          {expandedVariant && (() => {
            const v = variants.find(x => x.id === expandedVariant);
            if (!v) return null;
            return (
              <div style={{ padding: '12px 16px', background: `${T.c}08`, borderTop: `1px solid ${T.b}` }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: T.c, marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Dimensions for: {v.label}
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {[['weight','Weight (kg)'],['height','Height (cm)'],['breadth','Breadth (cm)'],['length','Length (cm)']].map(([field, lbl]) => (
                    <div key={field} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <label style={{ fontSize: 9, color: T.t3, textTransform: 'uppercase', fontWeight: 600 }}>{lbl}</label>
                      <input type="number" value={v[field]}
                        onChange={e => updateVariant(v.id, field, e.target.value)}
                        placeholder="0" step="0.01" min="0"
                        style={{ width: 80, padding: '6px 8px', border: `1px solid ${T.b2}`, borderRadius: 4, fontSize: 11, color: T.t, background: T.bg3, fontFamily: 'inherit', outline: 'none' }} />
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* Variant summary */}
          <div style={{ padding: '8px 16px', background: T.bg3, borderTop: `1px solid ${T.b}`, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 10, color: T.t3 }}>
              {variants.filter(v => v.price).length}/{variants.length} variants have prices set
            </span>
            {variants.some(v => !v.price) && (
              <span style={{ fontSize: 10, color: T.a, fontWeight: 600, fontFamily: 'monospace' }}>
                ⚠ Set prices for all variants before submitting
              </span>
            )}
          </div>
        </div>
      )}

      {/* ── Info when no variation attributes selected ── */}
      {attributes.length > 0 && variants.length === 0 && (
        <div style={{ padding: '14px 16px', background: `${T.c}08`, border: `1px dashed ${T.c}40`, borderRadius: 8, fontSize: 11, color: T.t3, fontFamily: 'monospace' }}>
          💡 Select values for an attribute AND check "Use for variation" to auto-generate the variant pricing matrix.
        </div>
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   MAIN COMPONENT
══════════════════════════════════════════════════════════════════════════════ */
const ProductForm = () => {
  const navigate = useNavigate();
  const { isDark } = useTheme();
  const T = getTheme(isDark);

  const [loading,   setLoading]   = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [categories, setCategories] = useState([]);
  const [activeTab, setActiveTab]   = useState('basic');
  const [detectedDistrict, setDetectedDistrict] = useState('');

  const [mainImagePreview,   setMainImagePreview]   = useState(null);
  const [otherImagesPreview, setOtherImagesPreview] = useState([]);
  const [files, setFiles] = useState({ main: null, others: [], ogImage: null });

  // ── Attribute & Variant state ──
  const [attributes, setAttributes] = useState([]);
  const [variants,   setVariants]   = useState([]);

  const [selectedPlatforms, setSelectedPlatforms] = useState({
    starial: true, amazon: false, flipkart: false, meesho: false,
  });

  const togglePlatform = (id) => {
    if (id === 'starial') return;
    setSelectedPlatforms(p => ({ ...p, [id]: !p[id] }));
  };

  const [formData, setFormData] = useState({
    name: '', short_description: '', description: '', extra_description: '',
    tags: '', category: '', tax_percentage: '0', indicator: '0',
    made_in: '', brand: '', hsn_code: '',
    is_prices_inclusive_tax: false, cod_allowed: true, is_returnable: false,
    is_cancelable: false, cancelable_till: 'received', is_attachment_required: false,
    video_type: '', video: '',
    price: '', special_price: '', buying_price: '',
    product_type: 'simple_product', manage_stock: true,
    sku: '', total_stock: '', stock_status: '1',
    total_allowed_quantity: '', minimum_order_quantity: 1, quantity_step_size: 1,
    warranty_period: '', guarantee_period: '',
    deliverable_type: '1', deliverable_zipcodes: '', deliverable_city_type: '0', deliverable_cities: '',
    pickup_location: '', weight: '', height: '', breadth: '', length: '',
    material: '', color: '', size: '',
    page_count: '', subject: '', publisher: '', author: '', language: '',
    book_type: '', medium: '',
    board: '', class_level: '', stream: '', academic_year: '',
    seo_page_title: '', seo_meta_keywords: '', seo_meta_description: '',
    addon_products: '',
    download_allowed: false, download_link_type: '', download_link: '',
    am_listing_id: '', am_condition: 'New', am_gift_wrap: false,
    fl_vertical: '', fl_return_policy: '7 Day', fl_style_code: '',
    mes_color_family: '', mes_fabric: '', mes_fragile: false,
  });

  useEffect(() => {
    api.get('/categories')
      .then(res => {
        if (Array.isArray(res.data)) setCategories(res.data);
        else if (res.data?.data) setCategories(res.data.data);
      })
      .catch(err => console.error('Categories load failed', err));

    const saved = localStorage.getItem('productFormDraft');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setFormData(prev => ({ ...prev, ...parsed.form }));
        if (parsed.platforms) setSelectedPlatforms(p => ({ ...p, ...parsed.platforms }));
        if (parsed.attributes) setAttributes(parsed.attributes);
        if (parsed.variants)   setVariants(parsed.variants);
      } catch (_) {}
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      if (formData.name) {
        localStorage.setItem('productFormDraft', JSON.stringify({
          form: formData, platforms: selectedPlatforms, attributes, variants,
        }));
      }
    }, 1000);
    return () => clearTimeout(t);
  }, [formData, selectedPlatforms, attributes, variants]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name === 'tax_selection') setFormData(prev => ({ ...prev, tax_percentage: value }));
    else setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleMainImageChange = (e) => {
    if (e.target.files[0]) {
      setFiles(prev => ({ ...prev, main: e.target.files[0] }));
      setMainImagePreview(URL.createObjectURL(e.target.files[0]));
    }
  };

  const handleOtherImagesChange = (e) => {
    if (!e.target.files) return;
    const MAX = 5; const remaining = MAX - files.others.length;
    if (remaining <= 0) { toast.warn('Maximum 5 additional images allowed.'); return; }
    const fileList = Array.from(e.target.files).slice(0, remaining);
    if (Array.from(e.target.files).length > remaining) toast.warn(`Only ${remaining} more image(s) allowed.`);
    setFiles(prev => ({ ...prev, others: [...prev.others, ...fileList] }));
    setOtherImagesPreview(prev => [...prev, ...fileList.map(f => URL.createObjectURL(f))]);
  };

  const handleAiAnalyze = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setAiLoading(true);
    setDetectedDistrict('');
    const form = new FormData();
    form.append('image', file);
    try {
      const { data } = await api.post('/generate-product-data', form);
      if (data.availableCategories?.length) setCategories(data.availableCategories);
      const slabs = [0, 5, 12, 18, 28];
      const taxVal = data.pricing?.taxPercentage;
      const detectedTax = taxVal != null
        ? slabs.reduce((p, c) => Math.abs(c - taxVal) < Math.abs(p - taxVal) ? c : p).toString()
        : '0';
      const deliverableType = data.deliverableType === 2 ? '2' : data.deliverableType === 3 ? '3' : '1';
      const zipcodes = Array.isArray(data.deliverableZipcodes) && data.deliverableZipcodes.length > 0
        ? data.deliverableZipcodes.join(', ') : '';
      if (zipcodes && data.detectedDistrict) setDetectedDistrict(data.detectedDistrict);
      const tagsStr = Array.isArray(data.tags) ? data.tags.join(', ') : (data.tags || '');
      const seoKeywordsStr = Array.isArray(data.seo?.metaKeywords) ? data.seo.metaKeywords.join(', ') : '';
      setFormData(prev => ({
        ...prev,
        name:              data.productName           || prev.name,
        brand:             data.brand                 || prev.brand,
        short_description: data.shortDescription      || prev.short_description,
        description:       data.description           || prev.description,
        tags:              tagsStr                    || prev.tags,
        made_in:           data.madeIn                || prev.made_in,
        category:          data.categoryId != null ? data.categoryId.toString() : prev.category,
        price:             data.pricing?.basePrice    != null ? data.pricing.basePrice.toString()    : prev.price,
        special_price:     data.pricing?.specialPrice != null && data.pricing.specialPrice > 0
                             ? data.pricing.specialPrice.toString() : prev.special_price,
        tax_percentage:    detectedTax,
        hsn_code:          data.pricing?.hsnCode      || prev.hsn_code,
        indicator:         data.pricing?.indicator    != null ? data.pricing.indicator.toString() : prev.indicator,
        is_prices_inclusive_tax: data.pricing?.taxIncluded ?? prev.is_prices_inclusive_tax,
        total_stock:            data.inventory?.stockQuantity    != null ? data.inventory.stockQuantity.toString() : prev.total_stock,
        minimum_order_quantity: data.inventory?.minOrderQuantity ?? prev.minimum_order_quantity,
        total_allowed_quantity: data.inventory?.maxOrderQuantity != null ? data.inventory.maxOrderQuantity.toString() : prev.total_allowed_quantity,
        cod_allowed:            data.inventory?.codAllowed   ?? prev.cod_allowed,
        is_returnable:          data.inventory?.returnable   ?? prev.is_returnable,
        is_cancelable:          data.inventory?.cancelable   ?? prev.is_cancelable,
        weight:  data.physicalAttributes?.weight   != null ? data.physicalAttributes.weight.toString()  : prev.weight,
        height:  data.physicalAttributes?.height   != null ? data.physicalAttributes.height.toString()  : prev.height,
        breadth: data.physicalAttributes?.width    != null ? data.physicalAttributes.width.toString()   : prev.breadth,
        length:  data.physicalAttributes?.length   != null ? data.physicalAttributes.length.toString()  : prev.length,
        material: data.physicalAttributes?.material || prev.material,
        color:    data.physicalAttributes?.color    || prev.color,
        size:     data.physicalAttributes?.size     || prev.size,
        warranty_period:      data.delivery?.warrantyPeriodMonths ? `${data.delivery.warrantyPeriodMonths} Months` : prev.warranty_period,
        guarantee_period:     data.delivery?.guaranteePeriodMonths ? `${data.delivery.guaranteePeriodMonths} Months` : prev.guarantee_period,
        deliverable_type:     zipcodes ? deliverableType : prev.deliverable_type,
        deliverable_zipcodes: zipcodes || prev.deliverable_zipcodes,
        page_count:    data.bookAttributes?.pageCount    != null ? data.bookAttributes.pageCount.toString() : prev.page_count,
        subject:       data.bookAttributes?.subject      || prev.subject,
        publisher:     data.bookAttributes?.publisher    || prev.publisher,
        author:        data.bookAttributes?.author       || prev.author,
        language:      data.bookAttributes?.language     || prev.language,
        board:         data.bookAttributes?.board        || prev.board,
        class_level:   data.bookAttributes?.classLevel   || prev.class_level,
        stream:        data.bookAttributes?.stream       || prev.stream,
        academic_year: data.bookAttributes?.academicYear || prev.academic_year,
        sku: data.sku || prev.sku,
        seo_page_title:       data.seo?.seoTitle        || prev.seo_page_title,
        seo_meta_description: data.seo?.metaDescription || prev.seo_meta_description,
        seo_meta_keywords:    seoKeywordsStr            || prev.seo_meta_keywords,
      }));
      setFiles(prev => ({ ...prev, main: file }));
      setMainImagePreview(URL.createObjectURL(file));
      let msg = `✅ AI Data Applied! Category: ${data.categoryName || 'Please select manually'}`;
      if (zipcodes && data.detectedDistrict) msg += ` · ${data.deliverableZipcodes.length} pincodes for ${data.detectedDistrict}`;
      toast.success(msg);
      if (data.categoryMatchWarning) toast.warn(data.categoryMatchWarning, { autoClose: 6000 });
    } catch (err) {
      toast.error(err.response?.data?.error || err.message || 'AI Analysis Failed.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name?.trim()) { toast.error('Product name is required'); return; }
    if (!formData.category)     { toast.error('Please select a category'); return; }

    const isVariable = formData.product_type === 'variable_product';

    // Variant validation
    if (isVariable && variants.length > 0) {
      const missingPrice = variants.some(v => !v.price);
      if (missingPrice) { toast.error('All variants must have a price set.'); return; }
    } else if (!isVariable && !formData.price) {
      toast.error('Price is required'); return;
    }

    setLoading(true);
    const platformsList = Object.entries(selectedPlatforms).filter(([, v]) => v).map(([k]) => k).join(',');

    // Build attribute_value_ids string for each variant (e.g. "Color:Red,Size:M")
    const variantPayload = variants.map((v, idx) => ({
      price:            v.price ? parseFloat(v.price) : 0,
      specialPrice:     v.specialPrice ? parseFloat(v.specialPrice) : null,
      sku:              v.sku || null,
      stock:            v.stock ? parseInt(v.stock) : 0,
      weight:           v.weight  ? parseFloat(v.weight)  : 0.0,
      height:           v.height  ? parseFloat(v.height)  : 0.0,
      breadth:          v.breadth ? parseFloat(v.breadth) : 0.0,
      length:           v.length  ? parseFloat(v.length)  : 0.0,
      availability:     parseInt(v.availability ?? '1'),
      status:           parseInt(v.status ?? '1'),
      attributeValueIds: Object.entries(v.attrValues).map(([k, val]) => `${k}:${val}`).join(','),
      sortOrder:        idx,
    }));

    // Attribute summary for product record (comma-separated e.g. "Color,Size")
    const attributeOrder = attributes.map(a => a.name).join(',');

    const payload = {
      name:             formData.name,
      shortDescription: formData.short_description,
      description:      formData.description,
      extraDescription: formData.extra_description,
      tags:             formData.tags,
      categoryId:       formData.category ? parseInt(formData.category) : null,
      brandName:        formData.brand,
      madeIn:           formData.made_in,
      hsnCode:          formData.hsn_code,
      indicator:        parseInt(formData.indicator) || 0,
      price:            isVariable ? (variants[0]?.price ? parseFloat(variants[0].price) : null) : (formData.price ? parseFloat(formData.price) : null),
      specialPrice:     isVariable ? (variants[0]?.specialPrice ? parseFloat(variants[0].specialPrice) : null) : (formData.special_price ? parseFloat(formData.special_price) : null),
      buyingPrice:      formData.buying_price ? parseFloat(formData.buying_price) : null,
      taxPercentage:    parseFloat(formData.tax_percentage) || 0,
      isPricesInclusiveTax: formData.is_prices_inclusive_tax ? 1 : 0,
      type:             formData.product_type,
      sku:              formData.sku,
      stock:            parseInt(formData.total_stock) || 0,
      stockStatus:      parseInt(formData.stock_status),
      availability:     parseInt(formData.stock_status),
      minimumOrderQuantity: formData.minimum_order_quantity,
      totalAllowedQuantity: formData.total_allowed_quantity ? parseInt(formData.total_allowed_quantity) : null,
      quantityStepSize: formData.quantity_step_size,
      codAllowed:       formData.cod_allowed ? 1 : 0,
      isReturnable:     formData.is_returnable ? 1 : 0,
      isCancelable:     formData.is_cancelable ? 1 : 0,
      cancelableTill:   formData.cancelable_till,
      isAttachmentRequired: formData.is_attachment_required ? 1 : 0,
      warrantyPeriod:   formData.warranty_period,
      guaranteePeriod:  formData.guarantee_period,
      weight:  formData.weight  ? parseFloat(formData.weight)  : 0.0,
      height:  formData.height  ? parseFloat(formData.height)  : 0.0,
      breadth: formData.breadth ? parseFloat(formData.breadth) : 0.0,
      length:  formData.length  ? parseFloat(formData.length)  : 0.0,
      // Attributes
      material:     formData.material || null,
      color:        formData.color    || null,
      size:         formData.size     || null,
      attributeOrder,
      // Variant data — sent as JSON array (backend creates product_variants rows)
      variants:     variantPayload.length > 0 ? variantPayload : null,
      // Books
      pageCount:    formData.page_count ? parseInt(formData.page_count) : null,
      subject:      formData.subject    || null,
      publisher:    formData.publisher  || null,
      author:       formData.author     || null,
      language:     formData.language   || null,
      bookType:     formData.book_type  || null,
      medium:       formData.medium     || null,
      board:        formData.board      || null,
      classLevel:   formData.class_level || null,
      stream:       formData.stream     || null,
      academicYear: formData.academic_year || null,
      deliverableType: formData.deliverable_type === '2' ? 2 : formData.deliverable_type === '3' ? 3 : formData.deliverable_type === '0' ? 0 : 1,
      deliverableZipcodes:  formData.deliverable_zipcodes || null,
      deliverableCityType:  parseInt(formData.deliverable_city_type) || 0,
      deliverableCities:    formData.deliverable_cities || null,
      pickupLocation:       formData.pickup_location || null,
      videoType: formData.video_type || null,
      video:     formData.video      || null,
      seoPageTitle:       formData.seo_page_title       || null,
      seoMetaKeywords:    formData.seo_meta_keywords     || null,
      seoMetaDescription: formData.seo_meta_description  || null,
      addonProducts:      formData.addon_products        || null,
      downloadAllowed:  formData.download_allowed  ? 1 : 0,
      downloadLinkType: formData.download_link_type || null,
      downloadLink:     formData.download_link      || null,
      platforms: platformsList,
      ...(selectedPlatforms.amazon && { amListingId: formData.am_listing_id || null, amCondition: formData.am_condition || null, amGiftWrap: formData.am_gift_wrap ? 1 : 0 }),
      ...(selectedPlatforms.flipkart && { flVertical: formData.fl_vertical || null, flReturnPolicy: formData.fl_return_policy || null, flStyleCode: formData.fl_style_code || null }),
      ...(selectedPlatforms.meesho && { mesColorFamily: formData.mes_color_family || null, mesFabric: formData.mes_fabric || null, mesFragile: formData.mes_fragile ? 1 : 0 }),
    };

    const fd = new FormData();
    fd.append('product', JSON.stringify(payload));
    if (files.main) fd.append('images', files.main);
    files.others.forEach(f => fd.append('images', f));
    if (files.ogImage) fd.append('ogImage', files.ogImage);

    try {
      await api.post('/seller/products', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      localStorage.removeItem('productFormDraft');
      toast.success('Product saved! Awaiting admin approval.');
      navigate('/seller/products');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Save Failed.');
    } finally {
      setLoading(false);
    }
  };

  const TABS = ['basic', 'pricing', 'media', 'shipping', 'inventory', 'attributes', 'books', 'seo', 'platforms', 'description'];
  const isDigital  = formData.product_type === 'digital_product';
  const isVariable = formData.product_type === 'variable_product';

  return (
    <div style={{ background: T.bg, minHeight: '100%', fontFamily: "'Space Grotesk', sans-serif", color: T.t }}>
      <style>{`
        .pf-input{background:${T.bg3};border:1px solid ${T.b2};color:${T.t};border-radius:6px;padding:8px 12px;font-size:12px;outline:none;width:100%;transition:all 0.2s;font-family:inherit;}
        .pf-input:focus{border-color:${T.c};box-shadow:0 0 0 3px ${T.c}15;}
        .pf-input::placeholder{color:${T.t3};}
        .pf-input:disabled{background:${T.bg2};color:${T.t3};cursor:not-allowed;}
        .pf-grid{display:grid;gap:16px;}
        .pf-grid-2{grid-template-columns:repeat(2,1fr);}
        .pf-grid-3{grid-template-columns:repeat(3,1fr);}
        .pf-grid-4{grid-template-columns:repeat(4,1fr);}
        .pf-layout{display:grid;grid-template-columns:1fr 360px;gap:24px;align-items:start;}
        @media(max-width:1100px){.pf-layout{grid-template-columns:1fr!important;}.pf-preview-col{order:-1;}.pf-grid-2,.pf-grid-3,.pf-grid-4{grid-template-columns:1fr;}}
        @media(max-width:768px){.pf-grid-2,.pf-grid-3,.pf-grid-4{grid-template-columns:1fr;}}
        .fa-spin{animation:spin 1s linear infinite;}
        @keyframes spin{from{transform:rotate(0deg);}to{transform:rotate(360deg)};}
        select.pf-input option{background:${T.s};color:${T.t};}
      `}</style>

      {/* HEADER */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: `1px solid ${T.b}`, background: T.bg2 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: T.t, display: 'flex', alignItems: 'center', gap: 8 }}>
            <FaBoxOpen color={T.c} /> Add New Product
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: 10, color: T.t3, fontFamily: 'monospace' }}>Create a new listing for your catalog</p>
        </div>
      </div>

      <div className="pf-layout" style={{ padding: '20px', maxWidth: '1600px', margin: '0 auto' }}>

        {/* ════════ LEFT: FORM ════════ */}
        <form onSubmit={handleSubmit} style={{ background: T.s, border: `1px solid ${T.b}`, borderRadius: 10, overflow: 'hidden' }}>

          {/* TAB NAV */}
          <div style={{ display: 'flex', overflowX: 'auto', background: T.bg2, borderBottom: `1px solid ${T.b}`, padding: '0 10px' }}>
            {TABS.map(tab => {
              const isActive = activeTab === tab;
              const pCount = Object.values(selectedPlatforms).filter(Boolean).length;
              const tabLabels = {
                basic: 'Basic Info', pricing: 'Pricing', media: 'Media',
                shipping: 'Shipping', inventory: 'Inventory',
                attributes: `Attributes${variants.length > 0 ? ` (${variants.length})` : ''}`,
                books: 'Books', seo: 'SEO',
                platforms: `🛒 Platforms${pCount > 1 ? ` (${pCount})` : ''}`,
                description: 'Description',
              };
              return (
                <button type="button" key={tab} onClick={() => setActiveTab(tab)} style={{
                  background: isActive ? `${T.c}11` : 'transparent',
                  border: 'none', borderBottom: `2px solid ${isActive ? T.c : 'transparent'}`,
                  color: isActive ? T.c : T.t2,
                  padding: '14px 16px', fontSize: 11, fontWeight: isActive ? 700 : 600,
                  cursor: 'pointer', whiteSpace: 'nowrap', textTransform: 'uppercase', letterSpacing: '0.5px',
                  transition: 'all 0.2s', fontFamily: 'inherit',
                }}>
                  {tabLabels[tab]}
                </button>
              );
            })}
          </div>

          <div style={{ padding: '20px' }}>

            {/* ════ BASIC TAB ════ */}
            <div style={{ display: activeTab === 'basic' ? 'block' : 'none' }}>
              <div style={{ marginBottom: 20 }}>
                <label style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
                  background: aiLoading ? T.bg3 : `${T.c}11`,
                  border: `2px dashed ${aiLoading ? T.b2 : T.c}88`,
                  padding: '16px', borderRadius: 8, cursor: aiLoading ? 'not-allowed' : 'pointer',
                  color: aiLoading ? T.t2 : T.c, fontWeight: 700, fontSize: 13, transition: 'all 0.2s',
                }}>
                  {aiLoading ? <><FaSpinner className="fa-spin" /> Analyzing Image with AI...</> : <><FaMagic /> Auto-Fill Data from Image</>}
                  <input type="file" hidden accept="image/*" onChange={handleAiAnalyze} disabled={aiLoading} />
                </label>
              </div>

              <div className="pf-grid" style={{ gap: 20 }}>
                <FormGroup label="Product Name" req T={T}>
                  <input className="pf-input" name="name" value={formData.name} onChange={handleChange} placeholder="e.g. Classmate Spiral Notebook 200 Pages" required />
                </FormGroup>

                <FormGroup label="Short Description" req note="A brief summary for product cards." T={T}>
                  <textarea className="pf-input" name="short_description" value={formData.short_description} onChange={handleChange} rows="2" required />
                </FormGroup>

                <FormGroup label="Category" req T={T}>
                  <CategoryTreeSelector categories={categories} value={formData.category} onChange={(id) => setFormData(p => ({ ...p, category: id }))} T={T} />
                </FormGroup>

                <FormGroup label="Product Type" T={T}>
                  <select className="pf-input" name="product_type" value={formData.product_type} onChange={handleChange}>
                    <option value="simple_product">Simple Product</option>
                    <option value="variable_product">Variable Product</option>
                    <option value="digital_product">Digital Product</option>
                  </select>
                </FormGroup>

                {isVariable && (
                  <div style={{ padding: '10px 14px', background: `${T.c}10`, border: `1px solid ${T.c}40`, borderRadius: 6, fontSize: 11, color: T.c }}>
                    💡 <strong>Variable Product:</strong> Go to the <strong>Attributes</strong> tab to add attributes (Color, Size, etc.) and generate the variant pricing matrix.
                  </div>
                )}

                <div className="pf-grid pf-grid-3">
                  <FormGroup label="Tax (GST)" T={T}>
                    <select className="pf-input" name="tax_selection" value={formData.tax_percentage} onChange={handleChange}>
                      <option value="0">No Tax (0%)</option>
                      <option value="5">GST 5%</option>
                      <option value="12">GST 12%</option>
                      <option value="18">GST 18%</option>
                      <option value="28">GST 28%</option>
                    </select>
                  </FormGroup>
                  {!isDigital && (
                    <FormGroup label="Indicator" T={T}>
                      <select className="pf-input" name="indicator" value={formData.indicator} onChange={handleChange}>
                        <option value="0">None</option>
                        <option value="1">Veg 🟢</option>
                        <option value="2">Non-Veg 🔴</option>
                      </select>
                    </FormGroup>
                  )}
                  <FormGroup label="Made In" T={T}>
                    <input className="pf-input" name="made_in" value={formData.made_in} onChange={handleChange} placeholder="Country of origin" />
                  </FormGroup>
                </div>

                <div className="pf-grid pf-grid-2">
                  <FormGroup label="Brand" T={T}>
                    <input className="pf-input" name="brand" value={formData.brand} onChange={handleChange} placeholder="Brand name" />
                  </FormGroup>
                  {!isDigital && (
                    <FormGroup label="HSN Code" T={T}>
                      <input className="pf-input" name="hsn_code" value={formData.hsn_code} onChange={handleChange} placeholder="e.g. 6205" />
                    </FormGroup>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', background: T.bg2, padding: 12, borderRadius: 8, border: `1px solid ${T.b}` }}>
                  <Checkbox label="Tax Inclusive"         name="is_prices_inclusive_tax" checked={formData.is_prices_inclusive_tax} onChange={handleChange} T={T} />
                  {!isDigital && <Checkbox label="COD Allowed"    name="cod_allowed"              checked={formData.cod_allowed}              onChange={handleChange} T={T} />}
                  {!isDigital && <Checkbox label="Returnable"     name="is_returnable"            checked={formData.is_returnable}            onChange={handleChange} T={T} />}
                  {!isDigital && <Checkbox label="Cancelable"     name="is_cancelable"            checked={formData.is_cancelable}            onChange={handleChange} T={T} />}
                  {!isDigital && <Checkbox label="Attachment Required" name="is_attachment_required" checked={formData.is_attachment_required} onChange={handleChange} T={T} />}
                </div>

                {formData.is_cancelable && !isDigital && (
                  <FormGroup label="Cancelable Till" T={T}>
                    <select className="pf-input" name="cancelable_till" value={formData.cancelable_till} onChange={handleChange}>
                      <option value="received">Till Received</option>
                      <option value="shipped">Till Shipped</option>
                      <option value="processed">Till Processed</option>
                    </select>
                  </FormGroup>
                )}

                <FormGroup label="Tags" note="Comma separated (e.g., fashion, summer, tee)" T={T}>
                  <input className="pf-input" name="tags" value={formData.tags} onChange={handleChange} placeholder="notebook, stationery, spiral" />
                </FormGroup>

                <FormGroup label="Addon Product IDs" note="Comma-separated product IDs" T={T}>
                  <input className="pf-input" name="addon_products" value={formData.addon_products} onChange={handleChange} placeholder="e.g. 12, 45, 67" />
                </FormGroup>
              </div>
            </div>

            {/* ════ PRICING TAB ════ */}
            <div style={{ display: activeTab === 'pricing' ? 'block' : 'none' }}>
              {isVariable ? (
                <div style={{ padding: '20px', background: `${T.c}08`, border: `1px dashed ${T.c}40`, borderRadius: 8, textAlign: 'center', color: T.t2, fontSize: 12 }}>
                  <strong style={{ color: T.c }}>Variable Product</strong><br/>
                  Pricing is configured per-variant in the <button type="button" onClick={() => setActiveTab('attributes')}
                    style={{ color: T.c, fontWeight: 700, background: 'none', border: 'none', cursor: 'pointer', fontSize: 12, textDecoration: 'underline' }}>
                    Attributes tab
                  </button>.
                </div>
              ) : (
                <>
                  <div style={{ background: `${T.c}15`, border: `1px solid ${T.c}40`, color: T.c, padding: '10px 14px', borderRadius: 6, fontSize: 11, marginBottom: 20 }}>
                    <strong>MRP Price</strong> shown to customers. <strong>Special</strong> is discounted.{' '}
                    <strong style={{ color: T.a }}>Buying Price</strong> is strictly internal.
                  </div>
                  <div className="pf-grid pf-grid-3" style={{ marginBottom: 20 }}>
                    <FormGroup label="MRP Price (₹)" req T={T}>
                      <input className="pf-input" type="number" name="price" value={formData.price} onChange={handleChange} step="0.01" min="0" placeholder="0.00" required />
                    </FormGroup>
                    <FormGroup label="Special Price (₹)" note="Leave blank to use MRP" T={T}>
                      <input className="pf-input" type="number" name="special_price" value={formData.special_price} onChange={handleChange} step="0.01" min="0" placeholder="0.00" />
                    </FormGroup>
                    <FormGroup label="Buying Price (₹) [Internal]" T={T}>
                      <input className="pf-input" style={{ borderColor: T.a, color: T.a }} type="number" name="buying_price" value={formData.buying_price} onChange={handleChange} step="0.01" min="0" placeholder="0.00" />
                    </FormGroup>
                  </div>
                  {formData.price && formData.buying_price && (
                    <div style={{ background: `${T.g}15`, border: `1px dashed ${T.g}80`, color: T.g, padding: '12px', borderRadius: 6, fontSize: 12, fontFamily: 'monospace' }}>
                      {(() => {
                        const sell = parseFloat(formData.price) || 0;
                        const buy  = parseFloat(formData.buying_price) || 0;
                        const profit = sell - buy;
                        const margin = sell > 0 ? ((profit / sell) * 100).toFixed(1) : 0;
                        return <>Est. Profit: <strong style={{ fontSize: 14 }}>₹{profit.toFixed(2)}</strong> &nbsp;|&nbsp; Margin: <strong style={{ fontSize: 14 }}>{margin}%</strong></>;
                      })()}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* ════ MEDIA TAB ════ */}
            <div style={{ display: activeTab === 'media' ? 'block' : 'none' }}>
              <div className="pf-grid pf-grid-2">
                <FormGroup label="Main Image" req note="Recommended 180×180 px" T={T}>
                  <label style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: 120, background: T.bg2, border: `2px dashed ${T.b2}`, borderRadius: 8, cursor: 'pointer', color: T.t3 }}>
                    <FaUpload size={20} style={{ marginBottom: 8 }} />
                    <span style={{ fontSize: 11, fontWeight: 600 }}>Click to Upload Main Image</span>
                    <input type="file" hidden onChange={handleMainImageChange} accept="image/*" />
                  </label>
                  {mainImagePreview && (
                    <div style={{ marginTop: 10, display: 'inline-block', border: `1px solid ${T.b}`, borderRadius: 6, padding: 4, background: T.bg2 }}>
                      <img src={mainImagePreview} style={{ height: 100, borderRadius: 4, objectFit: 'cover' }} alt="Main Preview" />
                    </div>
                  )}
                </FormGroup>

                <FormGroup label={`Additional Images (${files.others.length}/5)`} note="Recommended 180×180 px" T={T}>
                  <label style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: 120, background: T.bg2, border: `2px dashed ${T.b2}`, borderRadius: 8, cursor: files.others.length >= 5 ? 'not-allowed' : 'pointer', color: files.others.length >= 5 ? T.r : T.t3, opacity: files.others.length >= 5 ? 0.5 : 1 }}>
                    <FaUpload size={20} style={{ marginBottom: 8 }} />
                    <span style={{ fontSize: 11, fontWeight: 600 }}>Click to Add More (Max 5)</span>
                    <input type="file" hidden onChange={handleOtherImagesChange} multiple accept="image/*" disabled={files.others.length >= 5} />
                  </label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                    {otherImagesPreview.map((src, idx) => (
                      <div key={idx} style={{ position: 'relative', border: `1px solid ${T.b}`, borderRadius: 6, padding: 2, background: T.bg2 }}>
                        <img src={src} style={{ width: 60, height: 60, borderRadius: 4, objectFit: 'cover' }} alt="" />
                        <button type="button" onClick={() => {
                          setFiles(p => ({ ...p, others: p.others.filter((_, i) => i !== idx) }));
                          setOtherImagesPreview(p => p.filter((_, i) => i !== idx));
                        }} style={{ position: 'absolute', top: -6, right: -6, background: T.r, border: 'none', borderRadius: '50%', width: 18, height: 18, color: '#fff', fontSize: 9, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <FaTimes />
                        </button>
                      </div>
                    ))}
                  </div>
                </FormGroup>
              </div>

              <hr style={{ borderColor: T.b, margin: '20px 0' }} />

              <div className="pf-grid pf-grid-2">
                <FormGroup label="Video Type" T={T}>
                  <select className="pf-input" name="video_type" value={formData.video_type} onChange={handleChange}>
                    <option value="">None</option>
                    <option value="self_hosted">Self Hosted</option>
                    <option value="youtube">YouTube</option>
                    <option value="vimeo">Vimeo</option>
                  </select>
                </FormGroup>
                {['youtube', 'vimeo'].includes(formData.video_type) && (
                  <FormGroup label="Video Link" T={T}>
                    <input className="pf-input" name="video" value={formData.video} onChange={handleChange} placeholder="Paste YouTube / Vimeo URL here" />
                  </FormGroup>
                )}
              </div>
            </div>

            {/* ════ SHIPPING TAB ════ */}
            <div style={{ display: activeTab === 'shipping' ? 'block' : 'none' }}>
              <div className="pf-grid pf-grid-3" style={{ marginBottom: 20 }}>
                {!isDigital && (<FormGroup label="Total Allowed Qty" T={T}><input className="pf-input" type="number" name="total_allowed_quantity" value={formData.total_allowed_quantity} onChange={handleChange} min="1" placeholder="Total Allowed Quantity" /></FormGroup>)}
                {!isDigital && (<FormGroup label="Min Order Qty" T={T}><input className="pf-input" type="number" name="minimum_order_quantity" value={formData.minimum_order_quantity} onChange={handleChange} min="1" /></FormGroup>)}
                {!isDigital && (<FormGroup label="Qty Step Size" T={T}><input className="pf-input" type="number" name="quantity_step_size" value={formData.quantity_step_size} onChange={handleChange} min="1" /></FormGroup>)}
              </div>
              {!isDigital && (
                <div className="pf-grid pf-grid-2" style={{ marginBottom: 20 }}>
                  <FormGroup label="Warranty Period" note="e.g. 12 Months" T={T}><input className="pf-input" name="warranty_period" value={formData.warranty_period} onChange={handleChange} placeholder="Warranty Period if any" /></FormGroup>
                  <FormGroup label="Guarantee Period" note="e.g. 6 Months" T={T}><input className="pf-input" name="guarantee_period" value={formData.guarantee_period} onChange={handleChange} placeholder="Guarantee Period if any" /></FormGroup>
                </div>
              )}
              {!isDigital && (
                <>
                  <div className="pf-grid pf-grid-2" style={{ marginBottom: 20 }}>
                    <FormGroup label="Pickup Location" T={T}><input className="pf-input" name="pickup_location" value={formData.pickup_location} onChange={handleChange} placeholder="Warehouse / Address" /></FormGroup>
                    <FormGroup label="Deliverable Type" T={T}>
                      <select className="pf-input" name="deliverable_type" value={formData.deliverable_type} onChange={handleChange}>
                        <option value="1">All Pincodes</option>
                        <option value="2">Included Pincodes Only</option>
                        <option value="3">Exclude Pincodes</option>
                        <option value="0">None</option>
                      </select>
                    </FormGroup>
                  </div>
                  {detectedDistrict && (
                    <div style={{ background: `${T.g}15`, border: `1px solid ${T.g}40`, color: T.g, padding: '8px 14px', borderRadius: 6, fontSize: 11, marginBottom: 12, fontFamily: 'monospace' }}>
                      📍 AI detected district: <strong>{detectedDistrict}</strong> — pincodes auto-filled below
                    </div>
                  )}
                  <FormGroup label="Deliverable Zipcodes" note="Comma separated. Auto-filled from AI." T={T}>
                    <textarea className="pf-input" name="deliverable_zipcodes" rows="3"
                      placeholder={formData.deliverable_type === '1' ? 'Set type to Included/Excluded first' : 'Comma separated pincodes...'}
                      value={formData.deliverable_zipcodes}
                      onChange={e => { setDetectedDistrict(''); handleChange(e); }}
                      disabled={formData.deliverable_type === '1' || formData.deliverable_type === '0'} />
                  </FormGroup>
                  <div className="pf-grid pf-grid-2" style={{ marginTop: 20 }}>
                    <FormGroup label="Deliverable City Type" T={T}>
                      <select className="pf-input" name="deliverable_city_type" value={formData.deliverable_city_type} onChange={handleChange}>
                        <option value="1">All Cities</option>
                        <option value="2">Included Cities Only</option>
                        <option value="3">Exclude Cities</option>
                        <option value="0">None</option>
                      </select>
                    </FormGroup>
                    <FormGroup label="Deliverable Cities" note="Comma-separated city IDs" T={T}>
                      <input className="pf-input" name="deliverable_cities" value={formData.deliverable_cities} onChange={handleChange}
                        placeholder="e.g. 1, 2, 3"
                        disabled={formData.deliverable_city_type === '1' || formData.deliverable_city_type === '0'} />
                    </FormGroup>
                  </div>
                </>
              )}
            </div>

            {/* ════ INVENTORY TAB ════ */}
            <div style={{ display: activeTab === 'inventory' ? 'block' : 'none' }}>
              {isVariable && variants.length === 0 && (
                <div style={{ padding: '14px', background: `${T.a}10`, border: `1px solid ${T.a}40`, borderRadius: 8, fontSize: 11, color: T.a, marginBottom: 16 }}>
                  ⚠ Variable product — stock is managed per-variant. Go to{' '}
                  <button type="button" onClick={() => setActiveTab('attributes')}
                    style={{ color: T.c, fontWeight: 700, background: 'none', border: 'none', cursor: 'pointer', fontSize: 11, textDecoration: 'underline' }}>
                    Attributes tab
                  </button>{' '}to generate variants.
                </div>
              )}
              {!isVariable && (
                <div style={{ background: T.bg2, border: `1px solid ${T.b}`, borderRadius: 8, padding: 16, marginBottom: 20 }}>
                  <div style={{ marginBottom: 16 }}>
                    <Checkbox label="Enable Stock Management" name="manage_stock" checked={formData.manage_stock} onChange={handleChange} T={T} />
                  </div>
                  {formData.manage_stock && (
                    <div className="pf-grid pf-grid-3" style={{ borderTop: `1px solid ${T.b}`, paddingTop: 16 }}>
                      <FormGroup label="SKU" note="Auto-generated by AI" T={T}><input className="pf-input" name="sku" value={formData.sku} onChange={handleChange} /></FormGroup>
                      <FormGroup label="Total Stock" T={T}><input className="pf-input" type="number" name="total_stock" value={formData.total_stock} onChange={handleChange} min="1" /></FormGroup>
                      <FormGroup label="Stock Status" T={T}>
                        <select className="pf-input" name="stock_status" value={formData.stock_status} onChange={handleChange}>
                          <option value="1">In Stock</option>
                          <option value="0">Out of Stock</option>
                        </select>
                      </FormGroup>
                    </div>
                  )}
                </div>
              )}
              {!isDigital && !isVariable && (
                <div className="pf-grid pf-grid-4" style={{ marginBottom: 20 }}>
                  <FormGroup label="Weight (kg)" T={T}><input className="pf-input" type="number" name="weight" value={formData.weight} onChange={handleChange} step="0.01" min="0.01" placeholder="0.50" /></FormGroup>
                  <FormGroup label="Height (cms)" T={T}><input className="pf-input" type="number" name="height" value={formData.height} onChange={handleChange} step="0.01" min="0.01" placeholder="10" /></FormGroup>
                  <FormGroup label="Breadth (cms)" T={T}><input className="pf-input" type="number" name="breadth" value={formData.breadth} onChange={handleChange} step="0.01" min="0.01" placeholder="10" /></FormGroup>
                  <FormGroup label="Length (cms)" T={T}><input className="pf-input" type="number" name="length" value={formData.length} onChange={handleChange} step="0.01" min="0.01" placeholder="10" /></FormGroup>
                </div>
              )}
              {isDigital && (
                <div style={{ background: T.bg2, border: `1px solid ${T.b}`, borderRadius: 8, padding: 16 }}>
                  <div style={{ marginBottom: 16 }}>
                    <Checkbox label="Is Download Allowed?" name="download_allowed" checked={formData.download_allowed} onChange={handleChange} T={T} />
                  </div>
                  {formData.download_allowed && (
                    <div className="pf-grid pf-grid-2">
                      <FormGroup label="Download Link Type" T={T}>
                        <select className="pf-input" name="download_link_type" value={formData.download_link_type} onChange={handleChange}>
                          <option value="">None</option>
                          <option value="self_hosted">Self Hosted</option>
                          <option value="add_link">Add Link</option>
                        </select>
                      </FormGroup>
                      {formData.download_link_type === 'add_link' && (
                        <FormGroup label="Download Link URL" T={T}>
                          <input className="pf-input" type="url" name="download_link" value={formData.download_link} onChange={handleChange} placeholder="Paste digital product link here" />
                        </FormGroup>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* ════ ATTRIBUTES TAB ════ */}
            <div style={{ display: activeTab === 'attributes' ? 'block' : 'none' }}>
              {!isVariable ? (
                /* Simple product: just show material/color/size fields */
                <div>
                  <div style={{ padding: '10px 14px', background: `${T.c}10`, border: `1px solid ${T.c}30`, borderRadius: 6, fontSize: 11, color: T.t2, marginBottom: 16 }}>
                    For <strong style={{ color: T.c }}>Simple Products</strong>, these are informational attributes shown on the product page.
                    Switch to <strong>Variable Product</strong> in Basic Info to enable variant-based pricing and stock.
                  </div>
                  <div className="pf-grid pf-grid-3">
                    <FormGroup label="Material" T={T}><input className="pf-input" name="material" value={formData.material} onChange={handleChange} placeholder="e.g. Cotton" /></FormGroup>
                    <FormGroup label="Color" T={T}><input className="pf-input" name="color" value={formData.color} onChange={handleChange} placeholder="e.g. Red" /></FormGroup>
                    <FormGroup label="Size" T={T}><input className="pf-input" name="size" value={formData.size} onChange={handleChange} placeholder="e.g. XL" /></FormGroup>
                  </div>
                </div>
              ) : (
                /* Variable product: full attribute + variant matrix */
                <AttributeManager
                  attributes={attributes}
                  onAttributesChange={setAttributes}
                  variants={variants}
                  onVariantsChange={setVariants}
                  T={T}
                  basePrice={formData.price}
                />
              )}
            </div>

            {/* ════ BOOKS TAB ════ */}
            <div style={{ display: activeTab === 'books' ? 'block' : 'none' }}>
              <div style={{ background: `${T.p}12`, border: `1px solid ${T.p}40`, color: T.p, padding: '10px 14px', borderRadius: 6, fontSize: 11, marginBottom: 20 }}>
                📚 Fill for books, textbooks, or educational materials. AI auto-fills from the image.
              </div>
              <div className="pf-grid pf-grid-3" style={{ marginBottom: 16 }}>
                <FormGroup label="Author" T={T}><input className="pf-input" name="author" value={formData.author} onChange={handleChange} placeholder="Author name" /></FormGroup>
                <FormGroup label="Publisher" T={T}><input className="pf-input" name="publisher" value={formData.publisher} onChange={handleChange} placeholder="Publisher name" /></FormGroup>
                <FormGroup label="Language" T={T}><input className="pf-input" name="language" value={formData.language} onChange={handleChange} placeholder="e.g. English" /></FormGroup>
              </div>
              <div className="pf-grid pf-grid-3" style={{ marginBottom: 16 }}>
                <FormGroup label="Book Type" T={T}>
                  <select className="pf-input" name="book_type" value={formData.book_type} onChange={handleChange}>
                    <option value="">-- Select --</option>
                    <option value="textbook">Textbook</option>
                    <option value="reference">Reference</option>
                    <option value="novel">Novel</option>
                    <option value="guide">Guide</option>
                  </select>
                </FormGroup>
                <FormGroup label="Medium" T={T}>
                  <select className="pf-input" name="medium" value={formData.medium} onChange={handleChange}>
                    <option value="">-- Select --</option>
                    <option value="English">English</option>
                    <option value="Hindi">Hindi</option>
                    <option value="Regional">Regional</option>
                    <option value="Bilingual">Bilingual</option>
                  </select>
                </FormGroup>
                <FormGroup label="Subject" T={T}><input className="pf-input" name="subject" value={formData.subject} onChange={handleChange} placeholder="e.g. Mathematics" /></FormGroup>
              </div>
              <div className="pf-grid pf-grid-3" style={{ marginBottom: 16 }}>
                <FormGroup label="Board" T={T}><input className="pf-input" name="board" value={formData.board} onChange={handleChange} placeholder="e.g. CBSE / ICSE / MP Board" /></FormGroup>
                <FormGroup label="Class / Level" T={T}><input className="pf-input" name="class_level" value={formData.class_level} onChange={handleChange} placeholder="e.g. Class 10" /></FormGroup>
              </div>
              <div className="pf-grid pf-grid-3">
                <FormGroup label="Stream" T={T}><input className="pf-input" name="stream" value={formData.stream} onChange={handleChange} placeholder="e.g. Science / Commerce" /></FormGroup>
                <FormGroup label="Academic Year" T={T}><input className="pf-input" name="academic_year" value={formData.academic_year} onChange={handleChange} placeholder="e.g. 2024-25" /></FormGroup>
                <FormGroup label="Page Count" T={T}><input className="pf-input" type="number" name="page_count" value={formData.page_count} onChange={handleChange} placeholder="e.g. 320" /></FormGroup>
              </div>
            </div>

            {/* ════ SEO TAB ════ */}
            <div style={{ display: activeTab === 'seo' ? 'block' : 'none' }}>
              <div className="pf-grid pf-grid-2" style={{ marginBottom: 20 }}>
                <FormGroup label="SEO Page Title" T={T}><input className="pf-input" name="seo_page_title" value={formData.seo_page_title} onChange={handleChange} placeholder="SEO Page Title" /></FormGroup>
                <FormGroup label="SEO Meta Keywords" T={T}><input className="pf-input" name="seo_meta_keywords" value={formData.seo_meta_keywords} onChange={handleChange} placeholder="keyword1, keyword2, …" /></FormGroup>
              </div>
              <FormGroup label="SEO Meta Description" note={`${formData.seo_meta_description.length}/160 chars`} T={T}>
                <textarea className="pf-input" name="seo_meta_description" rows="3" value={formData.seo_meta_description} onChange={handleChange} placeholder="SEO meta description" />
              </FormGroup>
              <div style={{ marginTop: 16 }}>
                <FormGroup label="SEO Open Graph Image" note="Recommended 131×131 px" T={T}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 10, background: T.bg2,
                    border: `2px dashed ${files.ogImage ? T.g : T.b2}`, padding: '12px',
                    borderRadius: 8, cursor: 'pointer', color: files.ogImage ? T.g : T.t3, fontSize: 11 }}>
                    <FaUpload />
                    <span>{files.ogImage ? `✓ ${files.ogImage.name}` : 'Upload OG Image'}</span>
                    <input type="file" hidden accept="image/*" onChange={(e) => {
                      if (e.target.files[0]) {
                        setFiles(prev => ({ ...prev, ogImage: e.target.files[0] }));
                        toast.success('OG image selected.');
                      }
                    }} />
                  </label>
                </FormGroup>
              </div>
            </div>

            {/* ════ PLATFORMS TAB ════ */}
            <div style={{ display: activeTab === 'platforms' ? 'block' : 'none' }}>
              <p style={{ fontSize: 12, color: T.t, marginBottom: 16, fontWeight: 600 }}>Select platforms to multi-list this product:</p>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 24 }}>
                <PlatformCard id="starial"  label="Starial"  locked={true}  selected={true}                        color="#7367F0" icon={<span style={{ fontWeight: 900 }}>S</span>} T={T} />
                <PlatformCard id="amazon"   label="Amazon"   locked={false} selected={selectedPlatforms.amazon}   color="#FF9900" icon={<FaAmazon />}                            onToggle={togglePlatform} T={T} />
                <PlatformCard id="flipkart" label="Flipkart" locked={false} selected={selectedPlatforms.flipkart} color="#2874F0" icon={<span style={{ fontWeight: 900 }}>F</span>} onToggle={togglePlatform} T={T} />
                <PlatformCard id="meesho"   label="Meesho"   locked={false} selected={selectedPlatforms.meesho}   color="#F43397" icon={<span style={{ fontWeight: 900 }}>M</span>} onToggle={togglePlatform} T={T} />
              </div>

              {selectedPlatforms.amazon && (
                <div style={{ border: `1px solid #FF990050`, borderRadius: 8, overflow: 'hidden', marginBottom: 16 }}>
                  <div style={{ background: '#FF990015', padding: '10px 14px', borderBottom: `1px solid #FF990030`, color: '#FF9900', fontWeight: 700, fontSize: 12, display: 'flex', alignItems: 'center', gap: 8 }}><FaAmazon /> Amazon Details</div>
                  <div className="pf-grid pf-grid-3" style={{ padding: 16, background: T.bg2 }}>
                    <FormGroup label="Listing ID (ASIN)" T={T}><input className="pf-input" name="am_listing_id" value={formData.am_listing_id} onChange={handleChange} /></FormGroup>
                    <FormGroup label="Condition" T={T}>
                      <select className="pf-input" name="am_condition" value={formData.am_condition} onChange={handleChange}>
                        <option value="New">New</option><option value="Used">Used</option><option value="Refurbished">Refurbished</option>
                      </select>
                    </FormGroup>
                    <div style={{ marginTop: 22 }}><Checkbox label="Gift Wrap Available" name="am_gift_wrap" checked={formData.am_gift_wrap} onChange={handleChange} T={T} /></div>
                  </div>
                </div>
              )}

              {selectedPlatforms.flipkart && (
                <div style={{ border: `1px solid #2874F050`, borderRadius: 8, overflow: 'hidden', marginBottom: 16 }}>
                  <div style={{ background: '#2874F015', padding: '10px 14px', borderBottom: `1px solid #2874F030`, color: '#2874F0', fontWeight: 700, fontSize: 12 }}>Flipkart Details</div>
                  <div className="pf-grid pf-grid-3" style={{ padding: 16, background: T.bg2 }}>
                    <FormGroup label="Vertical" T={T}><input className="pf-input" name="fl_vertical" value={formData.fl_vertical} onChange={handleChange} /></FormGroup>
                    <FormGroup label="Return Policy" T={T}>
                      <select className="pf-input" name="fl_return_policy" value={formData.fl_return_policy} onChange={handleChange}>
                        <option value="7 Day">7 Day Return</option><option value="10 Day">10 Day</option><option value="No Return">No Return</option>
                      </select>
                    </FormGroup>
                    <FormGroup label="Style Code" T={T}><input className="pf-input" name="fl_style_code" value={formData.fl_style_code} onChange={handleChange} /></FormGroup>
                  </div>
                </div>
              )}

              {selectedPlatforms.meesho && (
                <div style={{ border: `1px solid #F4339750`, borderRadius: 8, overflow: 'hidden', marginBottom: 16 }}>
                  <div style={{ background: '#F4339715', padding: '10px 14px', borderBottom: `1px solid #F4339730`, color: '#F43397', fontWeight: 700, fontSize: 12 }}>Meesho Details</div>
                  <div className="pf-grid pf-grid-3" style={{ padding: 16, background: T.bg2 }}>
                    <FormGroup label="Color Family" T={T}>
                      <select className="pf-input" name="mes_color_family" value={formData.mes_color_family} onChange={handleChange}>
                        <option value="">Select...</option><option value="Red">Red</option><option value="Blue">Blue</option><option value="Black">Black</option><option value="White">White</option>
                      </select>
                    </FormGroup>
                    <FormGroup label="Fabric" T={T}><input className="pf-input" name="mes_fabric" value={formData.mes_fabric} onChange={handleChange} /></FormGroup>
                    <div style={{ marginTop: 22 }}><Checkbox label="Fragile Item" name="mes_fragile" checked={formData.mes_fragile} onChange={handleChange} T={T} /></div>
                  </div>
                </div>
              )}
            </div>

            {/* ════ DESCRIPTION TAB ════ */}
            <div style={{ display: activeTab === 'description' ? 'block' : 'none' }}>
              <div className="pf-grid" style={{ gap: 20 }}>
                <FormGroup label="Full Description" T={T}>
                  <textarea className="pf-input" name="description" rows="6" value={formData.description} onChange={handleChange} placeholder="Full product description with specifications" />
                </FormGroup>
                <FormGroup label="Extra Description" T={T}>
                  <textarea className="pf-input" name="extra_description" rows="3" value={formData.extra_description} onChange={handleChange} placeholder="Extra details, FAQ, care instructions…" />
                </FormGroup>
              </div>
            </div>

          </div>

          {/* FOOTER ACTIONS */}
          <div style={{ background: T.bg2, borderTop: `1px solid ${T.b}`, padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <button type="button" onClick={() => { localStorage.removeItem('productFormDraft'); window.location.reload(); }}
              style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'transparent', border: `1px solid ${T.b2}`, color: T.t2, padding: '8px 16px', borderRadius: 6, cursor: 'pointer', fontSize: 12, fontWeight: 600, fontFamily: 'inherit' }}>
              <FaUndo /> Reset Form
            </button>
            <div style={{ textAlign: 'center', flex: 1, padding: '0 20px' }}>
              {isVariable && variants.length > 0 && (
                <p style={{ margin: 0, fontSize: 10, color: variants.some(v => !v.price) ? T.a : T.g, fontFamily: 'monospace' }}>
                  {variants.filter(v => v.price).length}/{variants.length} variants priced
                </p>
              )}
            </div>
            <button type="submit" disabled={loading}
              style={{ display: 'flex', alignItems: 'center', gap: 8, background: T.c, border: 'none', color: '#000', padding: '8px 24px', borderRadius: 6, cursor: loading ? 'not-allowed' : 'pointer', fontSize: 12, fontWeight: 700, fontFamily: 'inherit' }}>
              {loading ? <FaSpinner className="fa-spin" /> : <FaSave />} Upload Product
            </button>
          </div>

        </form>

        {/* ════════ RIGHT: LIVE PREVIEW ════════ */}
        <div className="pf-preview-col">
          <ProductPreviewPanel
            formData={formData}
            mainImagePreview={mainImagePreview}
            otherImagesPreview={otherImagesPreview}
            selectedPlatforms={selectedPlatforms}
          />
        </div>

      </div>
    </div>
  );
};

export default ProductForm;