import pt from '@/assets/data/ano-biblico.pt-br.json';
import en from '@/assets/data/ano-biblico.en-us.json';

const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const numbers = (plan: string[][][]) =>
  plan.map((month) => month.map((day) => day.map((text) => text.match(/\d+/g))));

describe.each([
  ['pt-br', pt],
  ['en-us', en],
])('%s plan', (_, plan) => {
  it('has two readings for every day of a 365-day year', () => {
    expect(plan.map((month) => month.length)).toEqual(DAYS);
    plan.flat().forEach((day) => {
      expect(day).toHaveLength(2);
      day.forEach((text) => expect(text.trim()).not.toBe(''));
    });
  });
});

it('has the same chapters and verses in both languages', () => {
  expect(numbers(en)).toEqual(numbers(pt));
});

it('uses the corrected readings and full book names', () => {
  expect(pt[0][0]).toEqual(['Gênesis 1 a 2', 'Mateus 1']);
  expect(pt[3][20][1]).toBe('Lucas 19:47 a 20:18');
  expect(pt[3][28][1]).toBe('Lucas 24:13-53');
  expect(pt[4][1]).toEqual(['2 Samuel 1 a 2', 'João 2:1-25']);
  expect(pt[9][25]).toEqual(['Jeremias 26:20 a 28', 'Filemom']);
  expect(pt[11][4][1]).toBe('1 João 3:11-24');
  expect(en[11][20]).toEqual(['Amos 5 to Obadiah 1', 'Revelation 11:3-19']);
});
