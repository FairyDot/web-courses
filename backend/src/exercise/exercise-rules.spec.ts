import { BadRequestException } from '@nestjs/common';
import { answerTextIssue, validateOptions } from './exercise-rules.js';

describe('Ответы только текстом', () => {
  it.each([
    '<img src="https://example.com/tank.png">',
    '<src https://example.com/tank.png>',
    '< IMG SRC=tank.png>',
    'src="tank.png"',
    '![танк](tank.png)',
    'https://example.com/tank.png',
    'www.example.com',
    'data:image/png;base64,AAAA',
  ])('блокирует картинку или ссылку %j', (text) => {
    expect(answerTextIssue(text)).toBeTypeOf('string');
  });

  it.each(['<p>', '<div class="box">', 'a < b', 'Array.prototype.map', '4', 'useState'])(
    'пропускает обычный ответ и код %j',
    (text) => {
      expect(answerTextIssue(text)).toBeUndefined();
    },
  );

  it('validateOptions не принимает вариант-картинку', () => {
    expect(() =>
      validateOptions('SINGLE_CHOICE', [
        { option: '<img src="t34.png">', position: 1, isValid: true },
        { option: 'Т-34', position: 2, isValid: false },
      ]),
    ).toThrow(BadRequestException);
  });
});
