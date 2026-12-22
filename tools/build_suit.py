"""python3 build_suit.py  ->  ../assets/suit.bin (hlavní zbroj) a ../assets/suit-lo.bin (hangár, letka)"""
import suit, pack, sys
if 'lo' in sys.argv: pack.pack(suit.build(.24, .11), '../assets/suit-lo.bin')
else: pack.pack(suit.build(.125, 1), '../assets/suit.bin')
