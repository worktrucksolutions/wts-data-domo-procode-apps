# Domo Pro Code — filter scenario matrix

| Scenario | Host filters | External embed? | Expected UI | Query path |
|----------|--------------|-----------------|-------------|------------|
| Domo page `dealer_name` = Corning Ford | names=`[Corning Ford]` | No | Locked select visible (“Set by page filter”) | `/data/v1` with dealer scope |
| Domo page `dealer_code` = corning | codes=`[corning]` | No | Select **hidden** | `/data/v1` with dealer scope |
| Domo page clear → All Dealers | names/codes empty (live clear) | No | Unlocked select when catalog >1 | Wait for manual pick; then SQL |
| User picks dealer after All Dealers | empty host + `manual` scope | No | Unlocked select, selection sticks | **SQL** bypass for metrics |
| CBI / private embed `pfilters` `dealer_code` | codes from URL and/or live | Yes | Select **hidden** | `/data/v1` (filters apply) |
| Embed scopes data but no filter events | empty host; page-scoped dealers = 1 | Yes | Select **hidden**, auto-lock | `/data/v1` with that dealer |
| Embed with only `dealer_name` wired | names single | Yes | Select **hidden** (treat as embed) | `/data/v1` with dealer scope |
| Multi-value host dealer filter | names or codes length >1 | Either | Unlocked select among scoped list | After user picks |

## Anti-patterns

- Re-merging URL `pfilters` after Domo sends `[]` → sticky Corning on All Dealers.
- Treating every iframe as an embed → Domo page cards flicker hide/wrong lock.
- Clearing `manualScope` on every filter event (including empty) → selection never loads data.
- Hard-resetting dealer list (`[]` + loading) on soft refresh → lock/unlock flicker loop.
- Using `/data/v1` for manual picks while page filters still stick → empty KPIs after clear.
