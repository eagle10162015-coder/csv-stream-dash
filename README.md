# CSV Stream Dash

Node 22 aggregator for the make.fun bounty. Reads `key,amount` CSV rows from `/input/<id>.in` and writes `key,count,sum,min,max` lines (ASCII-sorted) to `/output/<id>.out`. Standard library only.
