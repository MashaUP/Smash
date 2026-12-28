"""Prove dall'interfaccia vera. Uso: python3 tests/e2e/prove.py [parole del titolo o del gruppo …]"""
import importlib, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import banco
for f in sorted(x[:-3] for x in os.listdir(os.path.dirname(os.path.abspath(__file__))) if x[0].isdigit() and x.endswith('.py')): importlib.import_module(f)
if __name__ == '__main__': sys.exit(0 if banco.corri(sys.argv[1:]) else 1)
