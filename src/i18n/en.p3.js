// Phase 03 strings: seeds, fertilizers, pesticides, stock, irrigation, soil, monitoring, alerts.
const en = {
  // units of materials
  'munit.kg': 'kg', 'munit.g': 'g', 'munit.l': 'litre', 'munit.ml': 'ml', 'munit.bag': 'bag', 'munit.packet': 'packet', 'munit.piece': 'piece',

  // materials (shared)
  'material.title.seed': 'Seeds', 'material.title.fertilizer': 'Fertilizers', 'material.title.pesticide': 'Pesticides',
  'material.desc.seed': 'Seed stock, purchases and where each seed was used.',
  'material.desc.fertilizer': 'Fertilizer stock, application history and schedule.',
  'material.desc.pesticide': 'Pesticide stock, spray history, safety and expiry.',
  'material.add.seed': 'Add seed', 'material.add.fertilizer': 'Add fertilizer', 'material.add.pesticide': 'Add pesticide',
  'material.edit.seed': 'Edit seed', 'material.edit.fertilizer': 'Edit fertilizer', 'material.edit.pesticide': 'Edit pesticide',
  'material.name.seed': 'Seed name', 'material.name.fertilizer': 'Fertilizer name', 'material.name.pesticide': 'Pesticide name',
  'material.empty.seed': 'No seeds yet', 'material.empty.fertilizer': 'No fertilizers yet', 'material.empty.pesticide': 'No pesticides yet',
  'material.emptyNote': 'Add a product and its opening stock. Use it on a crop and the stock goes down automatically.',
  'material.apply.seed': 'Use', 'material.apply.fertilizer': 'Apply', 'material.apply.pesticide': 'Spray',
  'material.tab.stock': 'Stock',
  'material.tab.apps.seed': 'Seed use', 'material.tab.apps.fertilizer': 'Applications & schedule', 'material.tab.apps.pesticide': 'Spray history',
  'material.noApps': 'Nothing recorded yet.',
  'material.count': 'Products', 'material.needAttention': 'Need attention',
  'material.brand': 'Brand', 'material.unit': 'Unit', 'material.supplier': 'Supplier', 'material.variety': 'Variety',
  'material.manufacturer': 'Manufacturer', 'material.germination': 'Germination rate (%)',
  'material.fertType': 'Fertilizer type', 'material.activeIngredient': 'Active ingredient', 'material.category': 'Product category',
  'material.targets': 'Target pest / disease', 'material.targetsHint': 'As written on the label',
  'material.phi': 'PHI (days)', 'material.phiHint': 'Pre-harvest interval from the label',
  'material.rei': 'REI (hours)', 'material.expiry': 'Expiry date',
  'material.reorder': 'Low-stock level', 'material.reorderHint': 'Warn me when stock falls to this amount (optional)',
  'material.safety': 'Safety instructions (from the label)',
  'material.opening': 'Opening stock (optional)', 'material.openingHint': 'Stock you already have today. You can add purchases later with "Stock in".',
  'material.deleteConfirm': 'Delete "{name}"? Products that were already used cannot be deleted.',
  'material.err.used': 'This product was already used on a crop, so it keeps its records and cannot be deleted.',
  'material.err.range': 'Enter a value from 0 to {max}',
  'fertType.chemical': 'Chemical', 'fertType.organic': 'Organic', 'fertType.biofertilizer': 'Bio-fertilizer', 'fertType.other': 'Other',
  'pestCat.insecticide': 'Insecticide', 'pestCat.fungicide': 'Fungicide', 'pestCat.herbicide': 'Herbicide', 'pestCat.miticide': 'Miticide', 'pestCat.other': 'Other',
  'pesticide.labelFirst': 'Always follow the product label and your local agriculture officer’s advice. Krishi360 only stores what you enter and never suggests doses.',
  'pesticide.labelInfo': 'Label: PHI {phi} days · REI {rei} hours · Expiry {expiry}',

  // stock
  'stock.in': 'Stock in', 'stock.adjust': 'Adjust', 'stock.history': 'History', 'stock.current': 'In stock',
  'stock.quantity': 'Quantity', 'stock.unitPrice': 'Price per unit (৳)', 'stock.avgPrice': 'Avg. price', 'stock.value': 'Stock value',
  'stock.totalValue': 'Total stock value', 'stock.balance': 'Balance', 'stock.type': 'Type', 'stock.detail': 'Details',
  'stock.direction': 'Change', 'stock.increase': 'Increase stock', 'stock.decrease': 'Decrease stock',
  'stock.reason': 'Reason (for example counted again, damaged)', 'stock.expiryHint': 'Updates the product expiry if you enter one',
  'stock.noHistory': 'No stock movements yet.',
  'stock.err.belowZero': 'Stock cannot go below zero. In stock: {available} {unit}',
  'stock.type.purchase': 'Purchase', 'stock.type.opening': 'Opening stock', 'stock.type.adjustment': 'Adjustment',
  'stock.type.activity': 'Used on crop', 'stock.type.in': 'Stock in', 'stock.type.out': 'Stock out', 'stock.type.adjust': 'Adjustment',

  // activity additions
  'activity.crop': 'Crop', 'activity.start': 'Start time', 'activity.end': 'End time',
  'activity.method': 'Method', 'activity.appliedBy': 'Applied by',
  'activity.waterIrrigation': 'Water used (litres)', 'activity.waterSpray': 'Water used for mixing (litres)', 'activity.waterShort': 'Water (L)',
  'activity.duration': 'Duration (minutes)', 'activity.pump': 'Pump / machine', 'activity.electricity': 'Electricity cost (৳)', 'activity.diesel': 'Diesel cost (৳)',
  'activity.result': 'Result', 'activity.nextInspection': 'Next inspection date', 'activity.nextPlanned': 'Next planned date', 'activity.nextShort': 'Next',
  'activity.ppe': 'Protective equipment (PPE) checklist',
  'activity.materials': 'Materials used', 'activity.material': 'Material', 'activity.quantity': 'Quantity',
  'activity.addMaterial': 'Add material', 'activity.noMaterials': 'No materials. Add seeds, fertilizer or pesticide from your stock.',
  'activity.otherCost': 'Other cost (labour, hire, etc.) (৳)', 'activity.totalCostPreview': 'Total cost of this activity',
  'activity.phiWarning': 'Pre-harvest interval: after spraying {product}, this crop should not be harvested before {date}.',
  'activity.err.pickMaterial': 'Choose a material for every row',
  'activity.err.duplicateMaterial': '"{name}" is listed twice. Use one row per material.',
  'activity.err.insufficient': 'Not enough "{name}" in stock. In stock: {available} {unit}',
  'activity.err.expiredPesticide': '"{name}" is expired and cannot be used.',
  'activity.err.locked': 'This crop is completed and locked.',
  'activity.err.missingMaterial': 'A selected material no longer exists.',
  'method.broadcast': 'Broadcasting', 'method.sideDressing': 'Side dressing', 'method.foliar': 'Foliar', 'method.spray': 'Spraying',
  'method.soil': 'Soil application', 'method.drip': 'Drip', 'method.other': 'Other',
  'method.flood': 'Flood', 'method.furrow': 'Furrow', 'method.sprinkler': 'Sprinkler', 'method.alternateWetting': 'Alternate wetting and drying',
  'ppe.gloves': 'Gloves', 'ppe.mask': 'Mask', 'ppe.goggles': 'Goggles', 'ppe.boots': 'Boots', 'ppe.longSleeves': 'Long sleeves',

  // irrigation
  'irrigation.title': 'Irrigation', 'irrigation.desc': 'Irrigation history, water and cost for every crop.',
  'irrigation.add': 'Add irrigation', 'irrigation.empty': 'No irrigation recorded yet', 'irrigation.totalCost': 'Total irrigation cost (done)',

  // soil
  'soil.title': 'Soil tests', 'soil.desc': 'Soil test results for each land. The newest pH updates the land profile.',
  'soil.add': 'Add soil test', 'soil.edit': 'Edit soil test', 'soil.empty': 'No soil tests yet', 'soil.emptyNote': 'Add the result of a soil test.',
  'soil.needLand': 'Add a land first.',
  'soil.ph': 'pH', 'soil.nitrogen': 'Nitrogen (N)', 'soil.phosphorus': 'Phosphorus (P)', 'soil.potassium': 'Potassium (K)',
  'soil.organicMatter': 'Organic matter (%)', 'soil.moisture': 'Moisture (%)', 'soil.plan': 'Improvement plan',
  'soil.unitsNote': 'Enter N, P and K in the same units as your soil test report.',
  'soil.deleteConfirm': 'Delete this soil test?',

  // monitoring
  'monitor.title': 'Crop monitoring & health history', 'monitor.add': 'Add observation', 'monitor.edit': 'Edit observation',
  'monitor.empty': 'No observations recorded for this crop.', 'monitor.type': 'Observation type', 'monitor.severity': 'Severity',
  'monitor.finding': 'What did you see?', 'monitor.action': 'Action taken', 'monitor.actionHint': 'For chemicals, record the spray under Pesticides and follow the label.',
  'monitor.photos': 'Photos', 'monitor.addPhoto': 'Add', 'monitor.photoHint': 'Up to {n} photos (JPG or PNG). They are shrunk and saved on this device.',
  'monitor.deleteConfirm': 'Delete this observation?',
  'monitor.err.next': 'Next inspection cannot be before the observation date',
  'monitor.err.photo.type': 'Only JPG or PNG photos can be added.', 'monitor.err.photo.size': 'That photo is too large (maximum 12 MB).',
  'monitor.type.general': 'General check', 'monitor.type.pest': 'Pest', 'monitor.type.disease': 'Disease', 'monitor.type.weed': 'Weed', 'monitor.type.growth': 'Growth',
  'severity.none': 'Healthy / none', 'severity.low': 'Low', 'severity.medium': 'Medium', 'severity.high': 'High',

  // alerts
  'dashboard.alertsTitle': 'Important alerts', 'dashboard.noAlerts': 'No alerts right now.', 'dashboard.moreAlerts': '{n} more alerts',
  'alert.expired': '{name} is expired ({date}) and still in stock.',
  'alert.expiringSoon': '{name} expires on {date}.',
  'alert.lowStock': 'Low stock: {name} ({qty} {unit} left).',
  'alert.phiActive': '{crop}: do not harvest before {date} (pre-harvest interval after {product}).',
  'alert.inspectionDue': '{crop}: inspection was due on {date}.',
  'alert.overdueActivity': 'Planned {type} was due on {date}.',
  'alert.badge.low': 'Low', 'alert.badge.expired': 'Expired', 'alert.badge.soon': 'Expiring soon',

  'audit.entity.materials': 'Product', 'audit.entity.stockTx': 'Stock', 'audit.entity.soilTests': 'Soil test', 'audit.entity.monitorings': 'Observation',
};

export default en;
