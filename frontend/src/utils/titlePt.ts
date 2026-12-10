export function titlePt(title: string): string {
  const exact: Record<string, string> = {
    'a 500-year-old house': 'Uma casa com 500 anos',
    'a thousand years of the avicenna canon': 'Mil anos do Cânone de Avicena',
    'a time for hope': 'Um tempo de esperança',
    'action sports': 'Desportos de ação',
    'advertisement for port wine': 'Publicidade ao vinho do Porto',
    'african heritage in portugal': 'Património africano em Portugal',
    'aga khan award for architecture': 'Prémio Aga Khan de Arquitetura',
    'aga khan music awards': 'Prémios Aga Khan de Música',
    'aicep - 35 years of converging': 'AICEP — 35 anos de convergência',
    'all for the nation': 'Tudo pela Nação',
    'angola - five years of peace': 'Angola — Cinco anos de paz',
    'africa day': 'Dia de África',
  };
  const exactTranslation = exact[title.toLocaleLowerCase('en')];
  if (exactTranslation) return exactTranslation;
  const monarchs: Record<string, string> = {
    pedro: 'Pedro', peter: 'Pedro', carlos: 'Carlos', charles: 'Carlos', manuel: 'Manuel',
    luis: 'Luís', louis: 'Luís', john: 'João', jose: 'José', joseph: 'José', afonso: 'Afonso',
    alfonso: 'Afonso', miguel: 'Miguel', michael: 'Miguel', sebastian: 'Sebastião', fernando: 'Fernando',
  };
  const royal = title.match(/^(King|Queen)\s+([A-Za-z]+)(\s+[IVXLCDM]+)?(.*)$/i);
  if (royal) {
    const name = monarchs[royal[2].toLocaleLowerCase('en')] ?? royal[2];
    return `D. ${name}${royal[3] ?? ''}${royal[4] ?? ''}`;
  }
  const terms: [RegExp, string][] = [
    [/\bPortuguese Guinea\b/gi, 'Guiné Portuguesa'], [/\bPortuguese India\b/gi, 'Índia Portuguesa'],
    [/\bPortuguese Timor\b/gi, 'Timor Português'], [/\bCape Verde\b/gi, 'Cabo Verde'],
    [/\bSt[.]? Thomas and Prince\b/gi, 'São Tomé e Príncipe'], [/\bPostage stamps?\b/gi, 'Selos postais'],
    [/\bPostage due\b/gi, 'Porteado'], [/\bPostal tax\b/gi, 'Taxa postal'], [/\bWar tax\b/gi, 'Taxa de guerra'],
    [/\bAir mail\b/gi, 'Correio aéreo'], [/\bParcel post\b/gi, 'Correio de encomendas'],
    [/\bAirmail\b/gi, 'Correio aéreo'], [/\bAircrafts?\b/gi, 'Aeronaves'], [/\bAirplanes?\b/gi, 'Aviões'],
    [/\bAirships?\b/gi, 'Dirigíveis'], [/\bAgriculture\b/gi, 'Agricultura'], [/\bAgricultural\b/gi, 'Agrícola'],
    [/\bAdvertisement\b/gi, 'Publicidade'], [/\bPort Wine\b/gi, 'vinho do Porto'],
    [/\bAction Sports\b/gi, 'Desportos de ação'], [/\bSports\b/gi, 'Desportos'],
    [/\bAfrican\b/gi, 'Africano'], [/\bAfrica\b/gi, 'África'], [/\bAmerica\b/gi, 'América'],
    [/\bAmerican\b/gi, 'Americano'], [/\bAnimals?\b/gi, 'Animais'], [/\bBirds\b/gi, 'Aves'],
    [/\bHeritage\b/gi, 'Património'], [/\bArchitecture\b/gi, 'Arquitetura'], [/\bMusic\b/gi, 'Música'],
    [/\bAward\b/gi, 'Prémio'], [/\bAwards\b/gi, 'Prémios'], [/\bFirst Flight\b/gi, 'Primeiro voo'],
    [/\bExhibition\b/gi, 'Exposição'], [/\bWorld Cup\b/gi, 'Campeonato do Mundo'],
    [/\bThreatened\b/gi, 'Ameaçados'], [/\bHouse\b/gi, 'Casa'], [/\bHope\b/gi, 'Esperança'],
    [/\bPortuguese-Brazilian\b/gi, 'Luso-Brasileira'], [/\bLisabon\b/gi, 'Lisboa'],
    [/\bStamp Exhibition\b/gi, 'Exposição Filatélica'], [/\bPostage Stamp\b/gi, 'Selo postal'],
    [/\bPostage stamps\b/gi, 'Selos postais'], [/\bCoat of Arms\b/gi, 'Brasão de armas'],
    [/\bColonial Empire\b/gi, 'Império Colonial'], [/\bColony\b/gi, 'Colónia'],
    [/\bDecade\b/gi, 'Década'], [/\bSchooling\b/gi, 'Escolarização'], [/\bChildren\b/gi, 'Crianças'],
    [/\bFlags\b/gi, 'Bandeiras'], [/\bNations\b/gi, 'Nações'], [/\bFootball\b/gi, 'Futebol'],
    [/\bTourism\b/gi, 'Turismo'], [/\bCoffee\b/gi, 'Café'], [/\bAwareness Campaign\b/gi, 'Campanha de sensibilização'],
    [/\bStructures\b/gi, 'Estruturas'], [/\bSurcharged\b/gi, 'sobretaxada'], [/\bOverprinted\b/gi, 'com sobrecarga'],
    [/\bNewspaper stamps?\b/gi, 'Selos de jornais'], [/\bCommemorative\b/gi, 'Comemorativa'],
    [/\bDefinitive\b/gi, 'Definitiva'], [/\bOverprint\b/gi, 'Sobrecarga'], [/\bRepublic\b/gi, 'República'],
  ];
  return terms.reduce((result, [pattern, translation]) => result.replace(pattern, translation), title);
}

