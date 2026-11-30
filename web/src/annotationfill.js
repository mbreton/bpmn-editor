// bpmn-js ne remplit jamais le fond d'un commentaire (TextAnnotation) ni d'un groupe (Group) : on dessine
// le fond choisi (couleur de remplissage de l'élément).
//  - commentaire : légèrement transparent, derrière le texte ;
//  - groupe : bpmn-js le dessine AU-DESSUS des éléments qu'il entoure (ordre de rendu le plus haut), on
//    teinte donc la zone par transparence + « multiply » : les éléments restent lisibles et cliquables
//    (le groupe ne capte pas les clics), et le fond sert à marquer les grandes phases du processus.
import BaseRenderer from 'diagram-js/lib/draw/BaseRenderer';
import { is, getDi } from 'bpmn-js/lib/util/ModelUtil';

export const fillOf = el => { const di = getDi(el); return di?.get?.('color:background-color') || di?.get?.('bioc:fill'); };

const FILLED = [
  { type: 'bpmn:TextAnnotation', style: { fillOpacity: '0.6' } },
  { type: 'bpmn:Group', style: { fillOpacity: '0.35', mixBlendMode: 'multiply' } }
];
const styleFor = el => FILLED.find(f => is(el, f.type))?.style;

class FillRenderer extends BaseRenderer {
  constructor(eventBus, bpmnRenderer) {
    super(eventBus, 1500);
    this.bpmnRenderer = bpmnRenderer;
  }
  canRender(el) { return !el.labelTarget && !!styleFor(el) && !!fillOf(el); }
  drawShape(parentGfx, el) {
    const rect = this.bpmnRenderer.drawShape(parentGfx, el);
    // bpmn-js pose « fill: none » en style : on le remplace au même endroit
    Object.assign(rect.style, { fill: fillOf(el) }, styleFor(el));
    if (is(el, 'bpmn:TextAnnotation')) rect.setAttribute('rx', '3');
    return rect;
  }
  getShapePath(el) { return this.bpmnRenderer.getShapePath(el); }
}
FillRenderer.$inject = ['eventBus', 'bpmnRenderer'];

export default { __init__: ['annotationFillRenderer'], annotationFillRenderer: ['type', FillRenderer] };
