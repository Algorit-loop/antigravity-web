#!/bin/bash
cd "$(dirname "$0")"
for f in agy.pid proxy.pid; do
  [ -f $f ] && p=$(cat $f) && grep -qaE 'agy|proxy\.js' /proc/$p/cmdline 2>/dev/null && kill $p
  rm -f $f
done
sleep 1
