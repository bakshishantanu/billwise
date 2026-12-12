import { describe, expect, it } from 'vitest';
import { amountInWords } from './amountInWords.js';

describe('amountInWords', () => {
  it.each([
    [174_180_600, 'Rupees seventeen lakh forty-one thousand eight hundred and six only'],
    [117_720_000, 'Rupees eleven lakh seventy-seven thousand two hundred only'],
    [4_980_000, 'Rupees forty-nine thousand eight hundred only'],
    [100, 'Rupee one only'],
    [2000, 'Rupees twenty only'],
    [10_000, 'Rupees one hundred only'],
    [100_100, 'Rupees one thousand and one only'],
    [1_000_000_000, 'Rupees one crore only'],
    [123_456_789_012, 'Rupees one hundred and twenty-three crore forty-five lakh sixty-seven thousand eight hundred and ninety and paise twelve only'],
    [945_050, 'Rupees nine thousand four hundred and fifty and paise fifty only'],
    [5, 'Paise five only'],
    [0, 'Rupees zero only'],
  ])('writes %i paise', (paise, words) => {
    expect(amountInWords(paise)).toBe(words);
  });
});
