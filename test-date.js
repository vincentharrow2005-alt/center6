const jalaaliDate = new Intl.DateTimeFormat('fa-IR-u-nu-latn', { year: 'numeric', month: 'numeric' }).format(new Date());
console.log(jalaaliDate);
