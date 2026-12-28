export const taxonomy = [
  { family: 'Aplosporellaceae', genera: ['Alanomyces', 'Aplosporella'] },
  { family: 'Botryosphaeriaceae', genera: [
    'Alanphillipsia', 'Barriopsis', 'Botryobambusa', 'Botryosphaeria', 'Cophinforma',
    'Diplodia', 'Dothiorella', 'Endomelanconiopsis', 'Eutiarosporella', 'Lasiodiplodia',
    'Macrophomina', 'Marasasiomyces', 'Mucoharknessia', 'Neodeightonia', 'Neofusicoccum',
    'Neoscytalidium', 'Oblongocollomyces', 'Phaeobotryon', 'Sakireeta', 'Sardiniella',
    'Sphaeropsis', 'Tiarosporella'
  ] },
  { family: 'Melanopsaceae', genera: ['Melanops'] },
  { family: 'Phyllostictaceae', genera: ['Phyllosticta', 'Pseudofusicoccum'] },
  { family: 'Planistromellaceae', genera: ['Kellermania', 'Umthunziomyces'] },
  { family: 'Saccharataceae', genera: ['Pileospora', 'Saccharata', 'Septorioides'] }
] as const

export const familyNames = taxonomy.map(item => item.family)

