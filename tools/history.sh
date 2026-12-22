#!/usr/bin/env bash
# Prints {"user": ..., "days": [["YYYY-MM-DD", commits], ...]} for a GitHub user, from the first year to today.
# Needs gh (signed in, or GH_TOKEN) and jq. Usage: tools/history.sh USER > dist/data.json
set -euo pipefail
user=$1

years=$(gh api graphql -f login="$user" -f query='
  query($login: String!) {
    user(login: $login) { contributionsCollection { contributionYears } }
  }' --jq '.data.user.contributionsCollection.contributionYears[]')

# GitHub returns at most one year per request
for y in $years; do
  gh api graphql -f login="$user" -f from="$y-01-01T00:00:00Z" -f to="$y-12-31T23:59:59Z" -f query='
    query($login: String!, $from: DateTime!, $to: DateTime!) {
      user(login: $login) {
        contributionsCollection(from: $from, to: $to) {
          contributionCalendar { weeks { contributionDays { date contributionCount } } }
        }
      }
    }' --jq '.data.user.contributionsCollection.contributionCalendar.weeks[].contributionDays[]
             | select(.contributionCount > 0) | [.date, .contributionCount]'
done | jq -s -c --arg user "$user" '{user: $user, days: sort}'
