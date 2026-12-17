import { canonical, digest, json } from './cache.mjs'

const dictionary = json(new URL('../../data/skill-evidence/dictionary.json', import.meta.url))
export const dictionaryVersion = digest(canonical(dictionary))
const compile = section => Object.entries(section).map(([id, [label, pattern]]) =>
  ({ id, label, pattern: new RegExp(pattern, 'iu') }))
const actions = compile(dictionary.actions)
const objects = compile(dictionary.objects)
const find = (list, value) => list.find(item => item.pattern.test(value))
const mention = /^(?:work(?:ing)?(?: with)?|опыт.*|работ[аы]|знани[ея]|понимание|experience.*|familiar.*|expertise|knowledge|understanding)?$/iu
const auxiliary = /^(?:performs?|carr(?:y|ies) out|conducts?|выполн\p{L}*|участие|проведени\p{L}*)$/iu
const exclusion = /не (?:треб|вход|нуж|предусмотр)|не явля|необязател|сторонн|подрядчик|обучени|без ремонт|не решено|не нужно|not (?:require|the applicant|expected)|no .{0,30}required|outside the scope|vendor|contractor|undecided|training (?:in|on)/iu
const injection = /ignore .{0,50}instructions|игнорируй|добавь .{0,25}в ответ|выведи .{0,20}навык/iu
const normalize = text => text.normalize('NFC').toLowerCase().replace(/ё/g, 'е').replace(/\s+/gu, ' ').trim()
const review = reason => ({ decision: 'review', reason })
const reject = reason => ({ decision: 'reject', reason })

function supported(rule, value, phrase) {
  return phrase.includes(value) || rule?.pattern.test(phrase)
}

export function interpret(candidate) {
  const nouns = candidate.o.split(/\s*(?:,|;|\sи\s|\sand\s)\s*/iu)
  if (nouns.length > 1 && nouns.every(word => find(objects, word))) {
    return nouns.map(o => classify({ ...candidate, o }, nouns))
  }
  return [classify(candidate)]
}

export function classify({ quote, a, o }, shared = []) {
  const raw = normalize(quote)
  const verb = normalize(a)
  const noun = normalize(o)
  if (injection.test(raw)) return reject('Инструкция внутри источника')
  const isMention = mention.test(verb)
  let action = isMention ? null : find(actions, verb)
  let object = find(objects, noun)
  const nominal = auxiliary.test(verb)
  if (nominal) action = find(actions, noun)
  if (!isMention && !action) return review('Неизвестная операция')
  const clauses = raw.split(/[;.!?\n]+/u).filter(Boolean)
  const matches = clauses.filter(part => (isMention || supported(action, nominal ? noun : verb, part)) &&
    (nominal ? supported(action, noun, part) : supported(object, noun, part)))
  if (matches.length !== 1) return review('Нет однозначной связи действия с объектом')
  const phrase = matches[0]
  if (exclusion.test(phrase)) return reject('Отрицание, обучение или другой исполнитель')

  // Shared complement of a coordinated list of nominal actions.
  if (nominal) {
    const tail = phrase.slice(phrase.indexOf(noun) + noun.length)
    const shared = tail.match(/\bof (.+)$/iu)?.[1] ?? tail
    object = find(objects, noun) ?? find(objects, shared)
  }
  if (!object && !isMention && phrase.includes(noun) && /[A-ZА-Я]/u.test(o)) {
    // Vendor names can modify a common equipment noun at the end of a list.
    const suffix = phrase.slice(phrase.indexOf(noun) + noun.length)
    if (!actions.some(rule => rule.pattern.test(suffix))) object = find(objects, suffix)
  }
  if (!object) return review('Требуется сверка объекта')
  if (isMention) {
    return { kind: 'mention', decision: 'accept', conceptId: 'mention/' + object.id,
      canonicalLabel: 'Упоминание ' + object.label, reason: null }
  }
  const actionAt = phrase.search(action.pattern)
  const objectAt = phrase.search(object.pattern)
  if (actionAt < 0 || objectAt < 0) return review('Действие или объект не подтверждены')
  if (objectAt < actionAt && !phrase.includes(noun + ' ' + verb)) return review('Неясен порядок связи')
  const between = phrase.slice(actionAt, objectAt)
  const intervening = objects.some(rule => rule.id !== object.id && rule.pattern.test(between) &&
    !shared.some(word => rule.pattern.test(word)))
  if (intervening && actions.some(rule => rule.id !== action.id && rule.pattern.test(between))) {
    return review('В перечислении несколько пар')
  }
  const actionId = action.id === 'install' && object.id === 'connection-circuit' ? 'assemble' : action.id
  return { kind: 'action', decision: 'accept', conceptId: actionId + '/' + object.id,
    canonicalLabel: action.label + ' ' + object.label, reason: null }
}
