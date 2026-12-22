"""Reproduce the five INP-export benchmarks run in Abaqus/Standard 2023.

Generate decks with Python 3 (MechFEM installed), then run Abaqus separately.
The archived CSV contains the observed ODB values, not generated estimates.
"""
import argparse
import csv
from pathlib import Path
from mechfem import write_abaqus_inp

HERE=Path(__file__).resolve().parents[1]/"docs/abaqus/exported"


def decks():
    return {
        "mf_truss2":write_abaqus_inp([[0,0],[2,0]],[[0,1]],200e9,.001,[0,0,20000,0],[0,1,3]),
        "mf_truss3":write_abaqus_inp([[0,0,0],[2,0,0]],[[0,1]],200e9,.001,[0,0,0,20000,0,0],[0,1,2,4,5]),
        "mf_beam2":write_abaqus_inp([[0,0],[2,0]],[[0,1]],200e9,.01,[0]*6,[0,1,2],frame=8e-6,distributed=[[1000,1000]]),
        "mf_frame3":write_abaqus_inp([[0,0,0],[2,0,0]],[[0,1]],200e9,.01,[0]*6+[1000,-2000,-3000,1000,0,0],[0,1,2,3,4,5],frame=(2e-5,3e-5,80e9,4e-5)),
        "mf_varying":write_abaqus_inp([[0,0],[2,0]],[[0,1]],200e9,.01,[0]*6,[0,1,2],frame=8e-6,distributed=[[0,1000]],allow_equivalent=True),
    }


def analytical():
    E=200e9;L=2.;A=.01;I=8e-6;Iy,Iz=2e-5,3e-5;G,J=80e9,4e-5
    return {
        ("mf_truss2","U2_x"):20000*L/(E*.001),("mf_truss2","RF1_x"):-20000.,
        ("mf_truss3","U2_x"):20000*L/(E*.001),("mf_truss3","RF1_x"):-20000.,
        ("mf_beam2","U2_y"):-1000*L**4/(8*E*I),("mf_beam2","RF1_y"):1000*L,
        ("mf_frame3","U2_x"):1000*L/(E*A),("mf_frame3","U2_y"):-2000*L**3/(3*E*Iz),("mf_frame3","U2_z"):-3000*L**3/(3*E*Iy),
        ("mf_frame3","UR2_x"):1000*L/(G*J),("mf_frame3","UR2_y"):3000*L**2/(2*E*Iy),("mf_frame3","UR2_z"):-2000*L**2/(2*E*Iz),
        ("mf_frame3","RF1_x"):-1000.,("mf_frame3","RF1_y"):2000.,("mf_frame3","RF1_z"):3000.,
        ("mf_frame3","RM1_x"):-1000.,("mf_frame3","RM1_y"):-3000*L,("mf_frame3","RM1_z"):2000*L,
        ("mf_varying","U2_y"):-11*1000*L**4/(120*E*I),("mf_varying","RF1_y"):1000*L/2,
    }


def compare_reference(path=HERE/"comparison.csv"):
    expected=analytical();seen=set();errors=[]
    with Path(path).open(newline='',encoding='utf-8') as f:
        for row in csv.DictReader(f):
            key=(row['job'],row['quantity'])
            if key not in expected or key in seen:raise ValueError(f'Unexpected or duplicate comparison: {key}')
            seen.add(key);reference=expected[key];observed=float(row['abaqus_2023']);error=abs(observed/reference-1)
            if error>1e-6:raise AssertionError(f'{key}: {observed} vs {reference}')
            errors.append(error)
    if seen!=set(expected):raise AssertionError('Incomplete comparison table')
    return len(errors),100*max(errors)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--generate',type=Path,help='Generate into a new, empty working directory.')
    args=parser.parse_args()
    if args.generate:
        args.generate.mkdir(parents=True,exist_ok=True)
        if any(args.generate.iterdir()):raise ValueError('Refusing to overwrite a nonempty directory.')
        for job,deck in decks().items():(args.generate/(job+'.inp')).write_text(deck,encoding='ascii')
        print('Generated five decks.')
    n,error=compare_reference();print(f'{n} archived Abaqus/Standard 2023 ODB checks, maximum relative error {error:.8g}%')


if __name__=='__main__':main()
