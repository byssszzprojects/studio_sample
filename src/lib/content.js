/**
 * Content helpers.
 *
 * Every string that must come from the owner is stored as
 * "[TODO: what we need from owner]". Nothing in /src/content is written by an
 * AI; the strings there are either functional UI labels or TODO placeholders.
 */
export const TODO_PREFIX = '[TODO:'

/** Builds a placeholder the dev overlay can find and the lint can list. */
export function TODO(what) {
  return `${TODO_PREFIX} ${what} from owner]`
}

/** Same marker, short enough for a table cell or a caption. */
export function shortTodo(what) {
  return `${TODO_PREFIX} ${what}]`
}

export function isTodo(value) {
  return typeof value === 'string' && value.trim().startsWith(TODO_PREFIX)
}

/** True when every string in a group is still a TODO placeholder. */
export function allTodo(values) {
  const list = Array.isArray(values) ? values : [values]
  return list.length > 0 && list.every((value) => isTodo(value))
}

/** Keeps links usable: a TODO email must not become a mailto: to a TODO. */
export function usableHref(value, build) {
  return isTodo(value) ? undefined : build(value)
}
