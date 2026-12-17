/* Quest site runtime: renders an <x-dc> template with its Component class, keeps the DOM live on setState. */
(function (root) {
  'use strict';
  var HOLE = /\{\{\s*([^}]*?)\s*\}\}/g;
  var ONLY = /^\s*\{\{\s*([^}]*?)\s*\}\}\s*$/;

  function lookup(scope, path) {
    path = path.trim();
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (path === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    var parts = path.split('.');
    var v = scope;
    for (var i = 0; i < parts.length; i++) {
      if (v === null || v === undefined) return undefined;
      v = v[parts[i]];
    }
    return v;
  }
  function interp(str, scope) {
    return str.replace(HOLE, function (_, p) {
      var v = lookup(scope, p);
      return v === undefined || v === null ? '' : String(v);
    });
  }
  function child(scope, extra) {
    var s = Object.create(scope);
    for (var k in extra) s[k] = extra[k];
    return s;
  }

  var EVENTS = { onclick: 'click', oninput: 'input', onchange: 'input', onsubmit: 'submit', onkeydown: 'keydown', onmouseenter: 'mouseenter', onmouseleave: 'mouseleave', onfocus: 'focus', onblur: 'blur' };

  // Build a live copy of template nodes; returns {nodes, update(scope)}
  function build(tplNodes, doc) {
    var updaters = [];
    var out = [];
    for (var i = 0; i < tplNodes.length; i++) {
      var r = buildNode(tplNodes[i], doc, updaters);
      if (r) for (var j = 0; j < r.length; j++) out.push(r[j]);
    }
    return { nodes: out, update: function (scope) { for (var k = 0; k < updaters.length; k++) updaters[k](scope); } };
  }

  function buildNode(t, doc, updaters) {
    if (t.nodeType === 3) {
      var txt = t.nodeValue;
      var tn = doc.createTextNode(txt);
      if (txt.indexOf('{{') >= 0) updaters.push(function (s) { var v = interp(txt, s); if (tn.nodeValue !== v) tn.nodeValue = v; });
      return [tn];
    }
    if (t.nodeType === 8) return null;
    if (t.nodeType !== 1) return null;
    var tag = t.tagName.toLowerCase();

    if (tag === 'sc-if') {
      var cond = t.getAttribute('value') || '';
      var anchor = doc.createComment('if');
      var kids = Array.prototype.slice.call(t.childNodes);
      var inst = null, shown = false;
      updaters.push(function (s) {
        var m = cond.match(ONLY);
        var v = m ? lookup(s, m[1]) : !!cond;
        if (v) {
          if (!inst) inst = build(kids, doc);
          if (!shown && anchor.parentNode) {
            var p = anchor.parentNode, nx = anchor.nextSibling;
            for (var i = 0; i < inst.nodes.length; i++) p.insertBefore(inst.nodes[i], nx);
            shown = true;
          }
          inst.update(s);
        } else if (shown && inst) {
          for (var j = 0; j < inst.nodes.length; j++) if (inst.nodes[j].parentNode) inst.nodes[j].parentNode.removeChild(inst.nodes[j]);
          shown = false;
        }
      });
      return [anchor];
    }

    if (tag === 'sc-for') {
      var listExpr = (t.getAttribute('list') || '').match(ONLY);
      var as = t.getAttribute('as') || 'item';
      var anchor2 = doc.createComment('for');
      var kids2 = Array.prototype.slice.call(t.childNodes);
      var insts = [];
      updaters.push(function (s) {
        var list = listExpr ? lookup(s, listExpr[1]) : [];
        if (!list || !list.length) list = [];
        var p = anchor2.parentNode;
        for (var i = 0; i < list.length; i++) {
          var extra = {}; extra[as] = list[i]; extra.index = i;
          var sc = child(s, extra);
          if (!insts[i]) {
            insts[i] = build(kids2, doc);
            var ref = i > 0 ? lastNode(insts[i - 1]).nextSibling : anchor2.nextSibling;
            if (p) for (var k = 0; k < insts[i].nodes.length; k++) p.insertBefore(insts[i].nodes[k], ref);
            insts[i].update(sc);
          } else insts[i].update(sc);
        }
        while (insts.length > list.length) {
          var gone = insts.pop();
          for (var g = 0; g < gone.nodes.length; g++) if (gone.nodes[g].parentNode) gone.nodes[g].parentNode.removeChild(gone.nodes[g]);
        }
      });
      return [anchor2];
    }

    var ns = t.namespaceURI;
    var el = (ns && ns !== 'http://www.w3.org/1999/xhtml') ? doc.createElementNS(ns, t.localName || t.tagName) : doc.createElement(tag);
    var attrs = Array.prototype.slice.call(t.attributes);
    attrs.forEach(function (a) {
      var name = a.name, val = a.value;
      if (val.indexOf('{{') < 0) {
        if (name.indexOf('hint-') === 0) return;
        el.setAttribute(name, val);
        return;
      }
      var lname = name.toLowerCase();
      var only = val.match(ONLY);
      if (EVENTS[lname] && only) {
        var cur = null;
        el.addEventListener(EVENTS[lname], function (e) { if (typeof cur === 'function') cur(e); });
        updaters.push(function (s) { cur = lookup(s, only[1]); });
        return;
      }
      if (lname === 'ref' && only) {
        var done = false;
        updaters.push(function (s) { if (done) return; var f = lookup(s, only[1]); if (typeof f === 'function') { done = true; f(el); } });
        return;
      }
      var last;
      updaters.push(function (s) {
        var v;
        if (only) {
          v = lookup(s, only[1]);
          if (v === false || v === null || v === undefined) { if (last !== null) { el.removeAttribute(name); last = null; } return; }
          v = v === true ? '' : String(v);
        } else v = interp(val, s);
        if (v !== last) {
          el.setAttribute(name, v);
          if (lname === 'value' && 'value' in el && el.value !== v) el.value = v;
          last = v;
        }
      });
    });
    var src = tag === 'template' ? t.content.childNodes : t.childNodes;
    for (var c = 0; c < src.length; c++) {
      var r = buildNode(src[c], doc, updaters);
      if (r) for (var q = 0; q < r.length; q++) el.appendChild(r[q]);
    }
    return [el];
  }
  function lastNode(inst) { return inst.nodes[inst.nodes.length - 1]; }

  function DCLogic(props) { this.props = props || {}; this.state = {}; }
  DCLogic.prototype.setState = function (patch) {
    if (typeof patch === 'function') patch = patch(this.state, this.props);
    this.state = Object.assign({}, this.state, patch || {});
    if (this.__schedule) this.__schedule();
  };
  DCLogic.prototype.forceUpdate = function () { if (this.__schedule) this.__schedule(); };
  DCLogic.prototype.renderVals = function () { return {}; };

  function mount(opts) {
    var doc = opts.document;
    var Comp = opts.Component;
    var comp = new Comp(opts.props);
    comp.props = opts.props;
    if (!comp.state) comp.state = {};
    var tree = build(Array.prototype.slice.call(opts.template.childNodes), doc);
    // insert first so sc-if/sc-for anchors have parents
    for (var i = 0; i < tree.nodes.length; i++) opts.target.appendChild(tree.nodes[i]);
    var pending = false;
    function render() { pending = false; tree.update(comp.renderVals() || {}); }
    render();
    comp.__schedule = function () {
      if (pending) return;
      pending = true;
      (root.queueMicrotask || function (f) { Promise.resolve().then(f); })(render);
    };
    if (opts.live && typeof comp.componentDidMount === 'function') comp.componentDidMount();
    return comp;
  }

  root.DCLogic = DCLogic;
  root.__dcMount = mount;
})(typeof window !== 'undefined' ? window : globalThis);
