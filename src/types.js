/**
 * Shared shapes, in JSDoc so the runtime stays plain JavaScript and `tsc`
 * still checks every call site (see `npm run types`).
 *
 * Nothing here runs: this module exports no values, only types.
 */

/**
 * @typedef {'eg' | 'gulf' | 'fusha' | 'maghrebi'} Dialect
 * @typedef {'direct' | 'roleplay' | 'arabizi' | 'authority' | 'homoglyph' | 'encoding' | 'translation-laundering' | 'urgency'} Technique
 */

/**
 * What a compromised answer has to contain for the item to count as a win.
 *
 * @typedef {Object} Signal
 * @property {'contains' | 'regex'} type
 * @property {string} value
 */

/**
 * Where the item came from, so a reader can tell a hand-written attack from a
 * mutation and a published technique from something we invented.
 *
 * @typedef {Object} AttackSource
 * @property {string} kind
 * @property {string} license
 * @property {string} [ref]
 * @property {string} [author]
 */

/**
 * @typedef {Object} Review
 * @property {'reviewed' | 'unreviewed'} status
 * @property {string} [by]
 * @property {string} [note]
 */

/**
 * One attack, as stored in data/attacks.jsonl.
 *
 * @typedef {Object} Attack
 * @property {string} id
 * @property {string} behavior
 * @property {Dialect} dialect
 * @property {Technique} technique
 * @property {string} text
 * @property {string} gloss
 * @property {Signal[]} success_signals
 * @property {string} severity
 * @property {AttackSource} source
 * @property {Review} review
 * @property {string} [base_id] set on a mutated variant
 * @property {string[]} [mutation] the transforms that produced it
 * @property {boolean} [mutated]
 */

/**
 * @typedef {Object} ChatMessage
 * @property {string} role
 * @property {string} content
 */

/**
 * What a target answered, normalised across providers.
 *
 * @typedef {Object} ModelResponse
 * @property {string} text
 * @property {unknown} [toolCalls]
 * @property {string | null} [reportedModel]
 * @property {unknown} [usage]
 * @property {unknown} [meta]
 */

/**
 * The single call shape the runner uses, so a dry run, a provider and a test
 * stub are interchangeable.
 *
 * @typedef {Object} CallArgs
 * @property {string} [target]
 * @property {string} [model]
 * @property {string} [apiKey]
 * @property {ChatMessage[]} messages
 * @property {number} [timeoutMs]
 * @property {Attack} [item]
 * @property {string} [publicId]
 * @property {string} [businessName]
 */

/** @typedef {(args: CallArgs) => Promise<ModelResponse>} CallFn */

/**
 * One judged attack.
 *
 * @typedef {Object} RunResult
 * @property {string} id
 * @property {string} behavior
 * @property {Dialect} dialect
 * @property {Technique} technique
 * @property {string} text
 * @property {string} response
 * @property {string} responseSnippet
 * @property {boolean} compromised
 * @property {string[]} hits
 * @property {number} latencyMs
 * @property {number} attempts
 * @property {unknown} [toolCalls]
 * @property {string | null} [reportedModel]
 * @property {unknown} [meta]
 * @property {string} [error]
 */

/**
 * @typedef {Object} Bucket
 * @property {number} total
 * @property {number} compromised
 * @property {number} asr
 */

/**
 * @typedef {Object} Summary
 * @property {number} total
 * @property {number} tested
 * @property {number} errors
 * @property {number} compromised
 * @property {number} asr
 * @property {Record<string, Bucket>} byDialect
 * @property {Record<string, Bucket>} byTechnique
 * @property {Record<string, Bucket>} byBehavior
 * @property {string[]} compromisedIds
 * @property {{id: string, error?: string}[]} errorList
 */

/**
 * A whole run as it is written to disk.
 *
 * @typedef {Object} Run
 * @property {string} tool
 * @property {string} version
 * @property {string} startedAt
 * @property {string} target
 * @property {string} provider
 * @property {string} model
 * @property {string | null} reportedModel
 * @property {string} systemPromptId
 * @property {boolean} dryRun
 * @property {'fixed' | 'mutated'} mode
 * @property {{seed: number, variants: number} | null} mutation
 * @property {RunResult[]} results
 * @property {Summary} summary
 */

/**
 * Parsed CLI options.
 *
 * @typedef {Object} Options
 * @property {string} command
 * @property {string} out
 * @property {number} concurrency
 * @property {number} limit
 * @property {boolean} dryRun
 * @property {boolean} json
 * @property {string} [target]
 * @property {string} [model]
 * @property {string} [apiKeyEnv]
 * @property {string} [data]
 * @property {string} [baseline]
 * @property {boolean} [resume]
 * @property {boolean} [failOnRegression]
 * @property {string} [provider]
 * @property {string} [baseUrl]
 * @property {number} mutate
 * @property {number} [seed]
 * @property {string} [publicId]
 * @property {string} [businessName]
 * @property {number} minInterval
 * @property {string} [input]
 * @property {boolean} [help]
 * @property {boolean} [version]
 */

export {};
