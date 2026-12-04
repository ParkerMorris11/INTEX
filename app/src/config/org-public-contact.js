'use strict';

// Public SR&C office contacts. This copy lives inside app/ so the deploy zip
// can require it. Views print the fields. They do not repeat the addresses.

module.exports = {
  email: 'solomonriseandcare@gmail.com',
  phones: [
    { display: '+677 715 0132', tel: '+6777150132' },
    { display: '+677 756 6868', tel: '+6777566868' },
  ],
};
