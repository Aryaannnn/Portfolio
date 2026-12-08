/*
  Certificates shown in the "Certificates" section of the home page.

  To add a certificate:
    1. Put an image of it in assets/certificates/ (a .jpg or .png, around 1600px wide is plenty).
    2. Copy one of the blocks below, paste it after the last one, and change the details.

  Fields:
    title  – the name shown on the card
    issuer – who issued it
    date   – when (any text, e.g. "2026" or "Jan – May 2026")
    image  – path to the certificate image; opens in the lightbox when "View" is clicked
    pdf    – (optional) path or link to a PDF version; used as a fallback while the image is missing
    logo   – (optional) small logo of the issuer shown on the card, with logoAlt describing it
*/
window.CERTIFICATES = [
  {
    title: 'Internship – IBM',
    issuer: 'Allsoft Solutions (IBM Business Partner)',
    date: 'Jan – May 2026 · 14 weeks',
    image: 'assets/certificates/ibm.jpg',
    pdf: 'assets/Aryan_Shrivastava_IBM_Internship_Certificate.pdf',
    width: 1546, height: 2089,
    logo: 'assets/certificates/ibm-business-partner.jpg', logoWidth: 352, logoHeight: 127, // taken from the certificate itself
    logoAlt: 'IBM Business Partner logo'
  }
  // , {
  //   title: 'Your next certificate',
  //   issuer: 'Issuer name',
  //   date: '2027',
  //   image: 'assets/certificates/next.jpg'
  // }
];
