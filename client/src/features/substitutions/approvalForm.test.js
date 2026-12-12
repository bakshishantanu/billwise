import { describe, expect, it } from 'vitest';
import { ApiError } from '../../shared/api.js';
import { orderLine } from '../../test/order.js';
import { emptyFields, lineChoices, newApproval, refusedFields, toRequest } from './approvalForm.js';

const filled = {
  soNumber: ' so-5011 ',
  soLine: '1',
  substitutePart: 'VG-UPS-1K5',
  approvedBy: 'Meera Joshi',
  approvedOn: '2026-12-11',
  sourceNote: '',
};

describe('approval form', () => {
  it('starts with what the link says', () => {
    expect(newApproval(new URLSearchParams('order=SO-5011&line=1&part=VG-UPS-1K5'))).toEqual({
      soNumber: 'SO-5011',
      soLine: '1',
      substitutePart: 'VG-UPS-1K5',
      approvedBy: '',
      approvedOn: '',
      sourceNote: '',
    });
  });

  it('starts empty without one', () => {
    expect(newApproval(new URLSearchParams('order='))).toMatchObject({ soNumber: '', soLine: null, substitutePart: '' });
  });

  it('names every field that is still empty, except the note', () => {
    expect(Object.keys(emptyFields(newApproval(new URLSearchParams())))).toEqual([
      'soNumber',
      'soLine',
      'substitutePart',
      'approvedBy',
      'approvedOn',
    ]);
    expect(emptyFields({ ...filled, approvedBy: '  ' })).toEqual({ approvedBy: 'Who at the customer agreed?' });
    expect(emptyFields(filled)).toEqual({});
  });

  it('offers the lines that are not cancelled', () => {
    const lines = [
      orderLine({ soLine: 1, part: 'UPS-1K', description: 'UPS, 1 kVA' }),
      orderLine({ soLine: 2, status: 'CANCELLED' }),
      orderLine({ soLine: 3, status: 'CANCELLED_BUT_SHIPPED' }),
    ];
    expect(lineChoices(lines)).toEqual([{ value: '1', label: '1, UPS-1K, UPS, 1 kVA' }]);
  });

  it('asks for the order number as Billwise writes it', () => {
    expect(toRequest(filled)).toMatchObject({ soNumber: 'SO-5011', soLine: 1, approvedOn: '2026-12-11' });
  });

  it("puts the server's words under the field they are about", () => {
    const error = new ApiError(422, 'VALIDATION_FAILED', 'Invalid.', [
      { path: 'body.approvedOn', message: 'The approval date is in the future.' },
    ]);
    expect(refusedFields(error)).toEqual({ approvedOn: 'The approval date is in the future.' });
  });

  it('has no field for any other failure', () => {
    expect(refusedFields(new ApiError(409, 'ALREADY_APPROVED', 'Already approved.', []))).toEqual({});
    expect(refusedFields(new ApiError(422, 'VALIDATION_FAILED', 'Invalid.', [{ path: 'body.other', message: 'No.' }]))).toEqual({});
  });
});
