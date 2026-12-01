/**
 * TextSleuth Rule-Based Lexicons & Deterministic Replacement Tables
 * Zero AI / Zero ML — Pure linguistic & statistical pattern dictionaries.
 */
(function (global) {
  'use strict';

  // Weighted AI cliché phrases & formal filler with deterministic human replacements.
  // weight: 1 (mild) to 3 (strong LLM marker)
  const AI_PHRASES = [
    // Strong LLM tropes (weight 3)
    { pattern: /\bdelve(?:s|d|ing)?\s+into\b/gi, weight: 3, replace: 'explore', label: 'delve into' },
    { pattern: /\bdelve(?:s|d|ing)?\b/gi, weight: 3, replace: 'dig', label: 'delve' },
    { pattern: /\btapestry\s+of\b/gi, weight: 3, replace: 'mix of', label: 'tapestry of' },
    { pattern: /\ba\s+testament\s+to\b/gi, weight: 3, replace: 'proof of', label: 'a testament to' },
    { pattern: /\btestament\s+to\b/gi, weight: 3, replace: 'proof of', label: 'testament to' },
    { pattern: /\bin\s+today'?s\s+(?:fast-paced|digital|modern|ever-evolving)\s+world\b/gi, weight: 3, replace: 'today', label: 'in today\'s [X] world' },
    { pattern: /\bit\s+is\s+(?:worth\s+noting|important\s+to\s+note|crucial\s+to\s+remember)\s+that\b/gi, weight: 3, replace: '', label: 'it is worth noting that' },
    { pattern: /\bit'?s\s+(?:worth\s+noting|important\s+to\s+note)\s+that\b/gi, weight: 3, replace: '', label: 'it\'s worth noting that' },
    { pattern: /\bplays\s+a\s+(?:crucial|pivotal|vital|key)\s+role\s+in\b/gi, weight: 3, replace: 'heavily shapes', label: 'plays a crucial role in' },
    { pattern: /\bplay\s+a\s+(?:crucial|pivotal|vital|key)\s+role\s+in\b/gi, weight: 3, replace: 'heavily shape', label: 'play a crucial role in' },
    { pattern: /\bever-evolving\s+landscape\b/gi, weight: 3, replace: 'shifting field', label: 'ever-evolving landscape' },
    { pattern: /\bunlocks\s+the\s+(?:full\s+)?potential\b/gi, weight: 3, replace: 'gets more out', label: 'unlocks the potential' },
    { pattern: /\bunlocking\s+the\s+(?:full\s+)?potential\b/gi, weight: 3, replace: 'getting more out', label: 'unlocking the potential' },
    { pattern: /\bunlock\s+the\s+(?:full\s+)?potential\b/gi, weight: 3, replace: 'get more out', label: 'unlock the potential' },
    { pattern: /\bembarks\s+on\s+a\s+journey\b/gi, weight: 3, replace: 'starts out', label: 'embarks on a journey' },
    { pattern: /\bembarking\s+on\s+a\s+journey\b/gi, weight: 3, replace: 'starting out', label: 'embarking on a journey' },
    { pattern: /\bembark\s+on\s+a\s+journey\b/gi, weight: 3, replace: 'start out', label: 'embark on a journey' },
    { pattern: /\bbeacon\s+of\b/gi, weight: 3, replace: 'model of', label: 'beacon of' },
    { pattern: /\bdouble-edged\s+sword\b/gi, weight: 2.5, replace: 'mixed blessing', label: 'double-edged sword' },
    { pattern: /\bparadigm\s+shift\b/gi, weight: 2.5, replace: 'major change', label: 'paradigm shift' },
    { pattern: /\bgame-?changer\b/gi, weight: 2, replace: 'turning point', label: 'game-changer' },

    // Medium LLM vocabulary & transitions (weight 2)
    { pattern: /\bfurthermore,?\s+/gi, weight: 2, replace: 'Also, ', label: 'Furthermore' },
    { pattern: /\bmoreover,?\s+/gi, weight: 2, replace: 'Plus, ', label: 'Moreover' },
    { pattern: /\badditionally,?\s+/gi, weight: 1.8, replace: 'On top of that, ', label: 'Additionally' },
    { pattern: /\bconsequently,?\s+/gi, weight: 1.8, replace: 'So ', label: 'Consequently' },
    { pattern: /\bin\s+conclusion,?\s+/gi, weight: 2.2, replace: 'To wrap up, ', label: 'In conclusion' },
    { pattern: /\bto\s+summarize,?\s+/gi, weight: 2, replace: 'In short, ', label: 'To summarize' },
    { pattern: /\bultimately,?\s+/gi, weight: 1.5, replace: 'In the end, ', label: 'Ultimately' },
    { pattern: /\bmultifaceted\b/gi, weight: 2.5, replace: 'complex', label: 'multifaceted' },
    { pattern: /\bcomprehensive\b/gi, weight: 1.8, replace: 'thorough', label: 'comprehensive' },
    { pattern: /\bunderscores\b/gi, weight: 2.2, replace: 'highlights', label: 'underscores' },
    { pattern: /\bunderscored\b/gi, weight: 2.2, replace: 'highlighted', label: 'underscored' },
    { pattern: /\bunderscoring\b/gi, weight: 2.2, replace: 'highlighting', label: 'underscoring' },
    { pattern: /\bunderscore\b/gi, weight: 2.2, replace: 'highlight', label: 'underscore' },
    { pattern: /\bleverage(?:s|d|ing)?\b/gi, weight: 2, replace: 'use', label: 'leverage' },
    { pattern: /\butilize(?:s|d|ing)?\b/gi, weight: 2, replace: 'use', label: 'utilize' },
    { pattern: /\bfoster(?:s|ed|ing)?\b/gi, weight: 2, replace: 'build', label: 'foster' },
    { pattern: /\bpivotal\b/gi, weight: 2, replace: 'key', label: 'pivotal' },
    { pattern: /\bseamlessly\b/gi, weight: 2, replace: 'smoothly', label: 'seamlessly' },
    { pattern: /\bseamless\b/gi, weight: 2, replace: 'smooth', label: 'seamless' },
    { pattern: /\bintricate\b/gi, weight: 2, replace: 'detailed', label: 'intricate' },
    { pattern: /\bnuanced\b/gi, weight: 2, replace: 'subtle', label: 'nuanced' },
    { pattern: /\brealm\s+of\b/gi, weight: 2.2, replace: 'world of', label: 'realm of' },
    { pattern: /\bmyriad\s+of\b/gi, weight: 2, replace: 'dozens of', label: 'myriad of' },
    { pattern: /\bplethora\s+of\b/gi, weight: 2, replace: 'plenty of', label: 'plethora of' },
    { pattern: /\bspearhead(?:s|ed|ing)?\b/gi, weight: 1.8, replace: 'lead', label: 'spearhead' },
    { pattern: /\bbolster(?:s|ed|ing)?\b/gi, weight: 1.8, replace: 'boost', label: 'bolster' },
    { pattern: /\bnavigate\s+the\s+complexities\b/gi, weight: 2.5, replace: 'handle the details', label: 'navigate the complexities' },
    { pattern: /\bin\s+order\s+to\b/gi, weight: 1.2, replace: 'to', label: 'in order to' },
    { pattern: /\bdue\s+to\s+the\s+fact\s+that\b/gi, weight: 1.5, replace: 'because', label: 'due to the fact that' },
    { pattern: /\bin\s+the\s+event\s+that\b/gi, weight: 1.4, replace: 'if', label: 'in the event that' },
    { pattern: /\bnot\s+only\s+([^,]+),\s+but\s+also\b/gi, weight: 1.8, replace: '$1, and also', label: 'not only... but also' },
    { pattern: /\bon\s+the\s+other\s+hand,?\s+/gi, weight: 1.4, replace: 'Then again, ', label: 'on the other hand' },
    { pattern: /\bthat\s+being\s+said,?\s+/gi, weight: 1.6, replace: 'Still, ', label: 'that being said' },
    { pattern: /\bhaving\s+said\s+that,?\s+/gi, weight: 1.6, replace: 'Even so, ', label: 'having said that' }
  ];

  // Formal sentence starters commonly overused by LLMs
  const FORMAL_STARTERS = new Set([
    'moreover', 'furthermore', 'additionally', 'consequently', 'therefore',
    'however', 'nevertheless', 'nonetheless', 'ultimately', 'interestingly',
    'notably', 'importantly', 'significantly', 'overall', 'finally', 'firstly',
    'secondly', 'thirdly', 'conversely', 'similarly'
  ]);

  // Contraction naturalization map (expanded -> contracted)
  const CONTRACTION_MAP = [
    { re: /\bit is\b/gi, rep: "it's" },
    { re: /\bthat is\b/gi, rep: "that's" },
    { re: /\bthere is\b/gi, rep: "there's" },
    { re: /\bhere is\b/gi, rep: "here's" },
    { re: /\bwhat is\b/gi, rep: "what's" },
    { re: /\bwho is\b/gi, rep: "who's" },
    { re: /\bdo not\b/gi, rep: "don't" },
    { re: /\bdoes not\b/gi, rep: "doesn't" },
    { re: /\bdid not\b/gi, rep: "didn't" },
    { re: /\bcannot\b/gi, rep: "can't" },
    { re: /\bcan not\b/gi, rep: "can't" },
    { re: /\bcould not\b/gi, rep: "couldn't" },
    { re: /\bwould not\b/gi, rep: "wouldn't" },
    { re: /\bshould not\b/gi, rep: "shouldn't" },
    { re: /\bwill not\b/gi, rep: "won't" },
    { re: /\bis not\b/gi, rep: "isn't" },
    { re: /\bare not\b/gi, rep: "aren't" },
    { re: /\bwas not\b/gi, rep: "wasn't" },
    { re: /\bwere not\b/gi, rep: "weren't" },
    { re: /\bhave not\b/gi, rep: "haven't" },
    { re: /\bhas not\b/gi, rep: "hasn't" },
    { re: /\bhad not\b/gi, rep: "hadn't" },
    { re: /\bthey are\b/gi, rep: "they're" },
    { re: /\bwe are\b/gi, rep: "we're" },
    { re: /\byou are\b/gi, rep: "you're" },
    { re: /\bthey have\b/gi, rep: "they've" },
    { re: /\bwe have\b/gi, rep: "we've" },
    { re: /\bi have\b/gi, rep: "I've" },
    { re: /\bi am\b/gi, rep: "I'm" },
    { re: /\bit will\b/gi, rep: "it'll" },
    { re: /\bthey will\b/gi, rep: "they'll" },
    { re: /\bwe will\b/gi, rep: "we'll" }
  ];

  // Common irregular past participles for passive voice heuristic
  const IRREGULAR_PARTICIPLES = new Set([
    'been', 'born', 'built', 'bought', 'caught', 'chosen', 'come', 'done',
    'drawn', 'driven', 'eaten', 'fallen', 'felt', 'found', 'forgiven',
    'forgotten', 'frozen', 'given', 'gone', 'grown', 'heard', 'held',
    'hidden', 'hit', 'kept', 'known', 'laid', 'led', 'left', 'lent',
    'let', 'lost', 'made', 'meant', 'met', 'paid', 'put', 'read', 'ridden',
    'risen', 'run', 'said', 'seen', 'sold', 'sent', 'set', 'shaken',
    'shown', 'shut', 'sung', 'sat', 'slept', 'spoken', 'spent', 'stood',
    'stolen', 'struck', 'sworn', 'taken', 'taught', 'told', 'thought',
    'thrown', 'understood', 'woken', 'worn', 'won', 'written'
  ]);

  // Sample texts for instant testing
  const SAMPLES = {
    ai: `In today's fast-paced digital world, artificial intelligence plays a crucial role in reshaping how organizations operate. Moreover, it is worth noting that modern software systems leverage a multifaceted tapestry of algorithms to optimize workflows seamlessly. Furthermore, businesses that embark on a journey to utilize these comprehensive tools often unlock the full potential of their operational data.

Additionally, the ever-evolving landscape of automation underscores the importance of adaptability. Consequently, leaders must navigate the complexities of digital transformation with nuanced strategies. In conclusion, adopting these pivotal technologies is a testament to forward-thinking innovation, and it is important to note that their impact will only continue to grow.`,

    human: `Yesterday afternoon my neighbor knocked on the door holding a bent aluminum colander and half a lemon. "Do you have baking soda?" she asked. Her sink had backed up right before dinner guests arrived, and she'd already tried boiling water twice.

We stood in her kitchen for twenty minutes watching gray bubbles fizz up the drain. Nothing happened at first. Then—with a loud, wet glug—the water vanished. She laughed, wiped her hands on her apron, and handed me the leftover lemon. Sometimes the oldest tricks beat fancy hardware-store chemicals, even if they smell faintly like a middle-school volcano project.`,

    mixed: `<article>
  <h1>How Remote Teams Communicate Better</h1>
  <p>Remote work changed everything about office culture. People used to walk over to a desk for a quick question; now they schedule a 30-minute video call or drop a message in Slack.</p>
  <p>Furthermore, it is worth noting that asynchronous communication plays a crucial role in fostering productivity across time zones. Moreover, teams that leverage comprehensive documentation tools can seamlessly navigate the complexities of distributed collaboration.</p>
  <p>Still, nothing beats a short, honest phone call when two teammates are stuck on a tough bug. Five minutes of talking clears up what forty messages cannot.</p>
</article>`
  };

  global.TextSleuthLexicon = {
    AI_PHRASES,
    FORMAL_STARTERS,
    CONTRACTION_MAP,
    IRREGULAR_PARTICIPLES,
    SAMPLES
  };
})(window);
