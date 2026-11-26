import type {
  ExtractedIssue, Department, Category, Priority, NLPStage, WorkOrder,
} from '../types';

// ─── Hinglish & Devanagari Hindi normalization dictionary ─────────────────────
const NORMALIZATION_MAP: Record<string, string> = {
  // Devanagari Hindi phrases (longest first)
  'लीक हो रहा है': 'is leaking',
  'लीक हो रही है': 'is leaking',
  'पानी टपक रहा है': 'water is leaking',
  'पानी बह रहा है': 'water is flowing',
  'पानी भर गया है': 'water is flooded',
  'नहीं चल रहा है': 'not working',
  'नहीं चल रहा': 'not working',
  'नहीं चल रही है': 'not working',
  'नहीं चल रही': 'not working',
  'नहीं जल रही': 'light not working',
  'खराब हो गया है': 'broken',
  'खराब हो गई है': 'broken',
  'खराब है': 'not working',
  'टूटा हुआ है': 'broken',
  'टूट गया है': 'broken',
  'टूट गई है': 'broken',
  'आग लग गई': 'fire',
  'शॉर्ट सर्किट': 'short circuit',
  'तीसरी मंजिल': 'third floor',
  'दूसरी मंजिल': 'second floor',
  'पहली मंजिल': 'first floor',
  'भूतल': 'ground floor',
  'कमरा नंबर': 'room',
  'वाटर कूलर': 'water cooler',
  'कल से': 'since yesterday',
  'आज सुबह से': 'since morning',
  'दो दिन से': 'since 2 days',
  'पानी': 'water',
  'नल': 'tap',
  'पाइप': 'pipe',
  'बिजली': 'electricity',
  'लाइट': 'light',
  'बत्ती': 'light',
  'बल्ब': 'bulb',
  'पंखा': 'fan',
  'एसी': 'air conditioner',
  'कूलर': 'cooler',
  'सफाई': 'cleaning',
  'गंदगी': 'dirt',
  'गंदा': 'dirty',
  'झाड़ू': 'sweeping',
  'कचरा': 'garbage',
  'वॉशरूम': 'washroom',
  'बाथरूम': 'washroom',
  'शौचालय': 'washroom',
  'टॉयलेट': 'washroom',
  'हॉस्टल': 'hostel',
  'कमरा': 'room',
  'दीवार': 'wall',
  'छत': 'ceiling',
  'खिड़की': 'window',
  'दरवाजा': 'door',
  'कुर्सी': 'chair',
  'मेज': 'table',
  'बेंच': 'bench',
  'इंटरनेट': 'internet',
  'वाईफाई': 'wifi',
  'वाई-फाई': 'wifi',
  'प्रोजेक्टर': 'projector',
  'कंप्यूटर': 'computer',
  'लाइब्रेरी': 'library',
  'कैंटीन': 'canteen',
  'लैब': 'laboratory',
  'क्लासरूम': 'classroom',
  'कॉरिडोर': 'corridor',
  'गलियारा': 'corridor',
  'चिंगारी': 'sparking',
  'आग': 'fire',
  'तुरंत': 'immediately',
  'जल्दी': 'urgent',
  'बाढ़': 'flooding',
  'और': 'and',
  'भी': 'also',
  'में': 'in',
  'पर': 'at',
  'भाई': '',
  'सर': '',

  // Hinglish phrases
  'leak ho raha hai': 'is leaking',
  'leak ho rahi hai': 'is leaking',
  'leak ho rhi hai': 'is leaking',
  'tapak raha hai': 'is leaking',
  'paani bhar gaya': 'flooding',
  'pani bhar gaya': 'flooding',
  'aag lag gayi': 'fire',
  'light nahi chal rahi': 'light not working',
  'light bhi nahi chal rahi': 'light not working',
  'light nahi jal rahi': 'light not working',
  'light band hai': 'light is off',
  'pankha nahi chal raha': 'fan not working',
  'pankha band hai': 'fan is off',
  'bijli chali gayi': 'power outage',
  'bijli nahi hai': 'no electricity',
  'kaam nahi kar raha': 'not working',
  'kaam nahi kar rahi': 'not working',
  'nahi chal raha': 'not working',
  'nahi chal rahi': 'not working',
  'kharab ho gaya': 'broken',
  'kharab ho gayi': 'broken',
  'kharab hai': 'not working',
  'toot gaya': 'broken',
  'toot gayi': 'broken',
  'toot gyi': 'broken',
  'beh raha hai': 'flowing',
  'bhar gayi': 'flooded',
  'bhar gaya': 'flooded',
  'turant karo': 'immediate action needed',
  'teesri manzil': 'third floor',
  'teesra floor': 'third floor',
  'doosra floor': 'second floor',
  'dusra floor': 'second floor',
  'pehla floor': 'first floor',
  'washroom mein': 'in the washroom',
  'water cooler': 'water cooler',
  'short circuit': 'short circuit',
  'paani tank': 'water tank',
  'kal se': 'since yesterday',
  '2 din se': 'since 2 days',
  'do din se': 'since 2 days',
  'teen din se': 'since 3 days',
  '3 din se': 'since 3 days',
  'ek hafte se': 'since 1 week',
  'kaafi time se': 'for a long time',
  'bahut dino se': 'for many days',
  'abhi abhi': 'just now',

  // Hinglish single words
  'paani': 'water',
  'pani': 'water',
  'nal': 'tap',
  'naal': 'tap',
  'bijli': 'electricity',
  'batti': 'light',
  'pankha': 'fan',
  'pankhaa': 'fan',
  'safai': 'cleaning',
  'saaf': 'clean',
  'gandagi': 'dirt',
  'ganda': 'dirty',
  'gandi': 'dirty',
  'jhadu': 'sweeping',
  'pochha': 'mopping',
  'deewar': 'wall',
  'diwar': 'wall',
  'chhat': 'ceiling',
  'khidki': 'window',
  'darwaza': 'door',
  'kursi': 'chair',
  'mez': 'table',
  'almari': 'cupboard',
  'toota': 'broken',
  'tooti': 'broken',
  'kamra': 'room',
  'manzil': 'floor',
  'galiyara': 'corridor',
  'aag': 'fire',
  'jaldi': 'urgent',
  'jldi': 'urgent',
  'turant': 'immediately',
  'aur': 'and',
  'bhi': 'also',
  'mein': 'in',
  'par': 'at',
  'kal': 'yesterday',
  'aaj': 'today',
  'subah': 'morning',
  'raat': 'night',
  'ke': '',
  'ki': '',
  'ka': '',
  'ko': '',
  'se': '',
  'bhai': '',
  'yaar': '',
  'sir': '',
  'madam': '',
};

// ─── Location patterns ────────────────────────────────────────────────────────
const FLOOR_PATTERNS: { pattern: RegExp; label: string }[] = [
  { pattern: /third[\s-]?floor|3rd[\s-]?floor|teesri\s*(manzil|floor)|तीसरी\s*मंजिल/i, label: 'Third Floor' },
  { pattern: /second[\s-]?floor|2nd[\s-]?floor|doosra\s*(manzil|floor)|dusra\s*(manzil|floor)|दूसरी\s*मंजिल/i, label: 'Second Floor' },
  { pattern: /first[\s-]?floor|1st[\s-]?floor|pehla\s*(manzil|floor)|पहली\s*मंजिल/i, label: 'First Floor' },
  { pattern: /ground[\s-]?floor|भूतल/i, label: 'Ground Floor' },
];

const PLACE_PATTERNS: { pattern: RegExp; label: string }[] = [
  { pattern: /computer\s*lab|कंप्यूटर\s*लैब/i, label: 'Computer Lab' },
  { pattern: /common\s*room/i, label: 'Common Room' },
  { pattern: /washroom|bathroom|toilet|restroom|वॉशरूम|बाथरूम|शौचालय|टॉयलेट/i, label: 'Washroom' },
  { pattern: /library|लाइब्रेरी/i, label: 'Library' },
  { pattern: /canteen|कैंटीन/i, label: 'Canteen' },
  { pattern: /lab(oratory)?|लैब/i, label: 'Laboratory' },
  { pattern: /classroom|class\s*room|क्लासरूम/i, label: 'Classroom' },
  { pattern: /corridor|galiyara|कॉरिडोर|गलियारा/i, label: 'Corridor' },
  { pattern: /admin(istration)?\s*(block|office)?/i, label: 'Admin Block' },
  { pattern: /academic\s*block\s*(\d+)?/i, label: 'Academic Block' },
  { pattern: /main\s*building/i, label: 'Main Building' },
];

// ─── Issue-category patterns (ordered specifically) ───────────────────────────
interface IssuePattern {
  keywords: RegExp;
  issue: string;
  category: Category;
  department: Department;
  basePriority: Priority;
}

const ISSUE_PATTERNS: IssuePattern[] = [
  {
    keywords: /water[\s-]?cooler|वाटर\s*कूलर/i,
    issue: 'Water Cooler Not Working',
    category: 'water_cooler',
    department: 'Maintenance',
    basePriority: 'medium',
  },
  {
    keywords: /drain|sewage|block(ed|age)|clog|overflow|badbu|stink|smell/i,
    issue: 'Drainage Blockage / Sewage Issue',
    category: 'plumbing',
    department: 'Plumbing',
    basePriority: 'high',
  },
  {
    keywords: /water[\s\w]{0,15}leak|leak(ing|age)?|pipe[\s-]?burst|flood|paani[\s\w]{0,10}(leak|tapak|beh)|पानी[\s\w]{0,10}(लीक|टपक|बह)|is leaking/i,
    issue: 'Water Leakage',
    category: 'plumbing',
    department: 'Plumbing',
    basePriority: 'high',
  },
  {
    keywords: /tap[\s\w]{0,12}(not|drip|broken)|nal[\s\w]{0,10}(kharab|toot|nahi)|no\s*water|water\s*not\s*com|नल/i,
    issue: 'Faulty Tap / No Water Supply',
    category: 'plumbing',
    department: 'Plumbing',
    basePriority: 'medium',
  },
  {
    keywords: /spark|short[\s-]?circuit|wire[\s\w]{0,10}(bare|exposed|broken|hanging)|चिंगारी|शॉर्ट\s*सर्किट/i,
    issue: 'Electrical Hazard – Sparking / Short Circuit',
    category: 'electrical',
    department: 'Electrical',
    basePriority: 'critical',
  },
  {
    keywords: /light[\s\w]{0,15}(not|broken|fuse|gone|off)|bulb|tube[\s-]?light|batti|लाइट|बत्ती|बल्ब/i,
    issue: 'Faulty Light',
    category: 'electrical',
    department: 'Electrical',
    basePriority: 'medium',
  },
  {
    keywords: /power[\s-]?(cut|outage|fail|gone)|electricity[\s\w]{0,10}(gone|not|no)|no\s*electricity|bijli[\s\w]{0,10}(nahi|chali|gay)|बिजली/i,
    issue: 'Power Outage / Electricity Failure',
    category: 'electrical',
    department: 'Electrical',
    basePriority: 'high',
  },
  {
    keywords: /socket|switch(board)?[\s\w]{0,12}(not|broken|spark)|plug/i,
    issue: 'Faulty Socket / Switchboard',
    category: 'electrical',
    department: 'Electrical',
    basePriority: 'medium',
  },
  {
    keywords: /\bfan\b|pankha|पंखा/i,
    issue: 'Faulty Fan',
    category: 'fan',
    department: 'Electrical',
    basePriority: 'medium',
  },
  {
    keywords: /\bac\b|air[\s-]?condition(er|ing)?|\bcooler\b|एसी|कूलर/i,
    issue: 'AC / Cooling Not Working',
    category: 'ac_cooling',
    department: 'Maintenance',
    basePriority: 'medium',
  },
  {
    keywords: /clean(ing)?|dirty|garbage|waste|dust|jhadu|safai|gandagi|sweeping|mop|सफाई|गंदगी|गंदा|कचरा/i,
    issue: 'Cleaning / Housekeeping Required',
    category: 'housekeeping',
    department: 'Housekeeping',
    basePriority: 'low',
  },
  {
    keywords: /wifi|wi[\s-]?fi|internet|network|इंटरनेट|वाईफाई/i,
    issue: 'Internet / Wi-Fi Issue',
    category: 'it_support',
    department: 'IT Support',
    basePriority: 'medium',
  },
  {
    keywords: /projector|computer|\bpc\b|printer|screen|प्रोजेक्टर|कंप्यूटर/i,
    issue: 'IT Equipment Not Working',
    category: 'it_support',
    department: 'IT Support',
    basePriority: 'medium',
  },
  {
    keywords: /chair|desk|bench|table|cupboard|almari|furniture|kursi|mez|कुर्सी|मेज|बेंच/i,
    issue: 'Broken / Damaged Furniture',
    category: 'furniture',
    department: 'Civil Maintenance',
    basePriority: 'low',
  },
  {
    keywords: /door|window|darwaza|khidki|दरवाजा|खिड़की/i,
    issue: 'Faulty Door / Window',
    category: 'structural',
    department: 'Civil Maintenance',
    basePriority: 'medium',
  },
  {
    keywords: /wall|ceiling|roof|seepage|crack|deewar|diwar|chhat|दीवार|छत/i,
    issue: 'Structural Damage – Wall / Ceiling',
    category: 'structural',
    department: 'Civil Maintenance',
    basePriority: 'high',
  },
];

// ─── Duration patterns ────────────────────────────────────────────────────────
const DURATION_PATTERNS: { pattern: RegExp; format: (m: RegExpMatchArray) => string }[] = [
  { pattern: /since\s+yesterday|kal\s+se|कल\s+से/i, format: () => 'Since yesterday' },
  { pattern: /since\s+(\d+)\s+days?/i, format: (m) => `Since ${m[1]} days` },
  { pattern: /(\d+)\s*(din|दिन)\s*(se|से)/i, format: (m) => `Since ${m[1]} days` },
  { pattern: /teen\s+din\s+se|तीन\s+दिन\s+से/i, format: () => 'Since 3 days' },
  { pattern: /do\s+din\s+se|दो\s+दिन\s+से/i, format: () => 'Since 2 days' },
  { pattern: /since\s+(this\s+)?morning|subah\s+se|सुबह\s+से/i, format: () => 'Since this morning' },
  { pattern: /since\s+(1|one)\s+week|ek\s+hafte\s+se|एक\s+हफ्ते\s+से/i, format: () => 'Since 1 week' },
  { pattern: /for\s+(a\s+)?long\s+time|for\s+many\s+days|kaafi\s+time\s+se|bahut\s+dino\s+se/i, format: () => 'For a long time' },
  { pattern: /just\s+now|abhi\s+abhi/i, format: () => 'Just now' },
  { pattern: /since\s+today|aaj\s+se|आज\s+से/i, format: () => 'Since today' },
];

const URGENCY_KEYWORDS: { pattern: RegExp; label: string }[] = [
  { pattern: /emergency/i, label: 'emergency' },
  { pattern: /spark(ing)?|चिंगारी/i, label: 'sparking' },
  { pattern: /\bfire\b|aag|आग/i, label: 'fire' },
  { pattern: /flood(ing|ed)?|बाढ़/i, label: 'flooding' },
  { pattern: /immediately|turant|jaldi|तुरंत|जल्दी/i, label: 'immediately/urgent' },
  { pattern: /danger(ous)?/i, label: 'dangerous' },
  { pattern: /electric\s*shock/i, label: 'electric shock' },
  { pattern: /short[\s-]?circuit|शॉर्ट\s*सर्किट/i, label: 'short circuit' },
  { pattern: /pipe[\s-]?burst|\bburst\b/i, label: 'burst' },
];

// ─── Helper: normalize text ───────────────────────────────────────────────────
export function normalizeText(raw: string): string {
  let text = raw.toLowerCase().trim();
  const sortedKeys = Object.keys(NORMALIZATION_MAP).sort((a, b) => b.length - a.length);

  for (const key of sortedKeys) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const isAsciiWord = /^[\u0020-\u007E]+$/.test(key);
    const regex = isAsciiWord
      ? new RegExp(`\\b${escaped}\\b`, 'gi')
      : new RegExp(escaped, 'gi');
    text = text.replace(regex, NORMALIZATION_MAP[key]);
  }

  text = text
    .replace(/\s+([,.!?])/g, '$1')
    .replace(/^[,;.\s]+/, '')
    .replace(/,\s*,+/g, ',')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// ─── Helper: extract location ─────────────────────────────────────────────────
export function extractLocation(text: string): string {
  const parts: string[] = [];

  const hostelMatch = text.match(/(?:hostel|हॉस्टल)\s*([a-zA-Z0-9]+)/i);
  if (hostelMatch) {
    parts.push(`Hostel ${hostelMatch[1].toUpperCase()}`);
  } else if (/hostel|हॉस्टल/i.test(text)) {
    parts.push('Hostel');
  }

  for (const { pattern, label } of FLOOR_PATTERNS) {
    if (pattern.test(text)) {
      parts.push(label);
      break;
    }
  }

  const roomMatch = text.match(/(?:room|kamra|कमरा)\s*(?:no\.?|number|नंबर)?\s*(\d+[a-zA-Z]?)/i)
    || text.match(/classroom\s*(\d+)/i);

  for (const { pattern, label } of PLACE_PATTERNS) {
    const m = text.match(pattern);
    if (m) {
      if (label === 'Classroom' && roomMatch) {
        parts.push(`Classroom ${roomMatch[1]}`);
      } else if (label === 'Academic Block' && m[1]) {
        parts.push(`Academic Block ${m[1]}`);
      } else {
        parts.push(label);
      }
      break;
    }
  }

  if (roomMatch && !parts.some((p) => p.includes(roomMatch[1]))) {
    parts.push(`Room ${roomMatch[1]}`);
  }

  return parts.join(' ').trim();
}

// ─── Helper: extract duration ─────────────────────────────────────────────────
export function extractDuration(text: string): string | undefined {
  for (const { pattern, format } of DURATION_PATTERNS) {
    const m = text.match(pattern);
    if (m) return format(m);
  }
  return undefined;
}

// ─── Helper: determine priority ───────────────────────────────────────────────
function determinePriority(text: string, basePriority: Priority): { priority: Priority; reason: string } {
  for (const kw of URGENCY_KEYWORDS) {
    if (kw.pattern.test(text)) {
      return {
        priority: 'critical',
        reason: `Urgency keyword detected: "${kw.label}"`,
      };
    }
  }
  return { priority: basePriority, reason: `Suggested based on issue category` };
}

// ─── Helper: compute heuristic confidence ─────────────────────────────────────
function computeConfidence(issue: ExtractedIssue): number {
  let score = 40;
  if (issue.location) score += 25;
  if (issue.duration) score += 10;
  if (issue.issue && issue.issue !== 'General Maintenance Issue') score += 15;
  if (issue.category !== 'general_maintenance') score += 5;
  return Math.min(score, 95);
}

// ─── Clause splitting for multi-issue segmentation ────────────────────────────
function splitIntoClauses(text: string): string[] {
  return text
    .split(/\s*(?:,\s*(?:aur|and)\s+|\s+(?:aur|and)\s+|[,;।.]\s*|\s+और\s+)/i)
    .map((c) => c.trim())
    .filter((c) => c.length > 0);
}

// ─── Main: segment text into independent issues ───────────────────────────────
export function segmentIssues(normalizedText: string, originalText: string): ExtractedIssue[] {
  const origClauses = splitIntoClauses(originalText);

  const sharedLocation = extractLocation(`${originalText} ${normalizedText}`);
  const extracted: ExtractedIssue[] = [];
  const seenKeys = new Set<string>();

  for (const clause of origClauses) {
    const clauseNorm = normalizeText(clause);
    if (!clauseNorm && !clause.trim()) continue;
    const combinedClause = `${clause} ${clauseNorm}`.toLowerCase();

    for (const pattern of ISSUE_PATTERNS) {
      if (pattern.keywords.test(combinedClause)) {
        const key = `${pattern.department}:${pattern.issue}`;
        if (seenKeys.has(key)) continue;
        seenKeys.add(key);

        const clauseLocation = extractLocation(combinedClause) || sharedLocation;
        const clauseDuration = extractDuration(combinedClause);
        const { priority, reason } = determinePriority(combinedClause, pattern.basePriority);

        const item: ExtractedIssue = {
          issue: pattern.issue,
          description: buildDescription(pattern, clauseLocation, clauseDuration),
          location: clauseLocation,
          department: pattern.department,
          category: pattern.category,
          duration: clauseDuration,
          priority,
          priorityReason: reason,
          confidence: 0,
          flaggedForReview: !clauseLocation,
          flagReason: !clauseLocation ? 'Location not specified – manual review required' : undefined,
        };
        item.confidence = computeConfidence(item);
        extracted.push(item);
      }
    }
  }

  // Fallback across whole text if clause split broke a multi-word pattern
  if (extracted.length === 0) {
    const combinedAll = `${originalText} ${normalizedText}`.toLowerCase();
    for (const pattern of ISSUE_PATTERNS) {
      if (pattern.keywords.test(combinedAll)) {
        const key = `${pattern.department}:${pattern.issue}`;
        if (seenKeys.has(key)) continue;
        seenKeys.add(key);

        const duration = extractDuration(combinedAll);
        const { priority, reason } = determinePriority(combinedAll, pattern.basePriority);
        const item: ExtractedIssue = {
          issue: pattern.issue,
          description: buildDescription(pattern, sharedLocation, duration),
          location: sharedLocation,
          department: pattern.department,
          category: pattern.category,
          duration,
          priority,
          priorityReason: reason,
          confidence: 0,
          flaggedForReview: !sharedLocation,
          flagReason: !sharedLocation ? 'Location not specified – manual review required' : undefined,
        };
        item.confidence = computeConfidence(item);
        extracted.push(item);
      }
    }
  }

  // Final fallback: general maintenance (low confidence)
  if (extracted.length === 0) {
    const combinedAll = `${originalText} ${normalizedText}`.toLowerCase();
    const duration = extractDuration(combinedAll);
    const { priority, reason } = determinePriority(combinedAll, 'low');
    const item: ExtractedIssue = {
      issue: 'General Maintenance Issue',
      description: buildDescription(
        {
          keywords: /.*/,
          issue: 'General Maintenance Issue',
          category: 'general_maintenance',
          department: 'General Maintenance',
          basePriority: 'low',
        },
        sharedLocation,
        duration,
      ),
      location: sharedLocation,
      department: 'General Maintenance',
      category: 'general_maintenance',
      duration,
      priority,
      priorityReason: reason,
      confidence: 0,
      flaggedForReview: true,
      flagReason: !sharedLocation
        ? 'Location and specific issue unclear – manual verification required'
        : 'Issue category unclear – manual verification required',
    };
    item.confidence = computeConfidence(item);
    extracted.push(item);
  }

  return extracted;
}

function buildDescription(p: IssuePattern, location: string, duration?: string): string {
  const loc = location ? ` at ${location}` : ' (location unspecified)';
  const dur = duration ? `, reported ${duration.toLowerCase()}` : '';
  return `${p.issue}${loc}${dur}. Auto-extracted from voice complaint.`;
}

// ─── Full 9-stage NLP Pipeline indicators ─────────────────────────────────────
export function getInitialStages(): NLPStage[] {
  return [
    { id: 'acquisition', name: '1. Voice Acquisition', status: 'pending' },
    { id: 'stt', name: '2. Speech-to-Text', status: 'pending' },
    { id: 'normalize', name: '3. Text Normalization', status: 'pending' },
    { id: 'segment', name: '4. Issue Segmentation', status: 'pending' },
    { id: 'extract', name: '5. Information Extraction', status: 'pending' },
    { id: 'classify', name: '6. Classification & Priority', status: 'pending' },
    { id: 'duplicate', name: '7. Duplicate Detection', status: 'pending' },
    { id: 'workorders', name: '8. Verification & Work Orders', status: 'pending' },
    { id: 'routing', name: '9. Routing & Tracking', status: 'pending' },
  ];
}

// ─── Duplicate detection: Jaccard token similarity ────────────────────────────
function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^\w\s]/g, '')
      .split(/\s+/)
      .filter((t) => t.length > 2),
  );
}

export function jaccardSimilarity(a: string, b: string): number {
  const setA = tokenize(a);
  const setB = tokenize(b);
  if (setA.size === 0 && setB.size === 0) return 1;
  if (setA.size === 0 || setB.size === 0) return 0;
  const intersection = new Set([...setA].filter((x) => setB.has(x)));
  const union = new Set([...setA, ...setB]);
  return intersection.size / union.size;
}

export interface DuplicateResult {
  workOrderId: string;
  similarity: number;
  matchedOn: string[];
}

export function detectDuplicates(
  issue: ExtractedIssue,
  existingWorkOrders: WorkOrder[],
  threshold: number,
): DuplicateResult[] {
  const results: DuplicateResult[] = [];
  for (const wo of existingWorkOrders) {
    if (wo.status === 'rejected' || wo.status === 'completed') continue;

    const matchedOn: string[] = [];
    let totalSim = 0;
    let weight = 0;

    // Issue text similarity (40%)
    const issueSim = jaccardSimilarity(issue.issue, wo.issue);
    totalSim += issueSim * 0.4;
    weight += 0.4;
    if (issueSim >= 0.4) matchedOn.push('Issue');

    // Location similarity (30%)
    if (issue.location && wo.location) {
      const locSim = jaccardSimilarity(issue.location, wo.location);
      totalSim += locSim * 0.3;
      weight += 0.3;
      if (locSim >= 0.4) matchedOn.push('Location');
    }

    // Department match (20%)
    totalSim += (issue.department === wo.department ? 1 : 0) * 0.2;
    weight += 0.2;
    if (issue.department === wo.department) matchedOn.push('Department');

    // Category match (10%)
    totalSim += (issue.category === wo.category ? 1 : 0) * 0.1;
    weight += 0.1;
    if (issue.category === wo.category) matchedOn.push('Category');

    const similarity = weight > 0 ? (totalSim / weight) * 100 : 0;
    if (similarity >= threshold) {
      results.push({ workOrderId: wo.id, similarity: Math.round(similarity), matchedOn });
    }
  }
  return results.sort((a, b) => b.similarity - a.similarity);
}
