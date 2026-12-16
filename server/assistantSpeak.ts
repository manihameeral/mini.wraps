type ShopLanguage = "en" | "ur" | "roman";
type Pair = { roman: string; ur: string };

const EXACT: Record<string, Pair> = {
  "Please wait a moment, then ask again. The FAQ still has shipping, payment, and cancellation.": {
    roman: "Thori der rukein, phir dobara poochein. FAQ mein shipping, payment, aur cancellation likhi hai.",
    ur: "تھوڑی دیر رکیں، پھر دوبارہ پوچھیں۔ سوالات والے صفحے پر شپنگ، ادائیگی، اور منسوخی لکھی ہے۔",
  },
  "Yes. The gifts are handmade, and each one is wrapped by hand.": {
    roman: "Jee. Gifts haath se tayyar kiye jate hain, aur har gift haath se wrap hota hai.",
    ur: "جی ہاں۔ تحفے ہاتھ سے تیار ہوتے ہیں، اور ہر تحفہ ہاتھ سے لپیٹا جاتا ہے۔",
  },
  "mini.wraps is an online shop. There is no shop to visit in person. You can order on this website.": {
    roman: "mini.wraps online shop hai. Yahan aane ke liye koi physical shop nahi. Aap isi website se order kar sakte hain.",
    ur: "mini.wraps آن لائن شاپ ہے۔ یہاں آنے کے لیے کوئی دکان نہیں۔ آپ اسی ویب سائٹ سے آرڈر کر سکتے ہیں۔",
  },
  "Some gift boxes and baskets include jewellery or a small accessory. mini.wraps does not sell gold or silver jewellery on its own.": {
    roman: "Kuch gift boxes aur baskets mein jewellery ya chhota accessory shamil hota hai. mini.wraps alag se sona ya chandi ki jewellery nahi bechta.",
    ur: "کچھ گفٹ باکس اور باسکٹ میں زیور یا چھوٹا سا لوازمہ شامل ہوتا ہے۔ mini.wraps الگ سے سونا یا چاندی کا زیور نہیں بیچتا۔",
  },
  "Some bouquets include chocolates. A small teddy is inside some gifts and is not sold on its own. Tell me the bouquet name and I will check that gift, or open Customize to build one.": {
    roman: "Kuch bouquets mein chocolates shamil hoti hain. Chhota teddy kuch gifts ke andar hota hai aur alag se nahi bikta. Bouquet ka naam batayein, main us gift ko dekhoon ga, ya Customize se khud banwayein.",
    ur: "کچھ بوکے میں چاکلیٹ شامل ہوتی ہیں۔ چھوٹا ٹیڈی کچھ تحائف کے اندر ہوتا ہے اور الگ سے نہیں بکتا۔ بوکے کا نام بتائیں، میں اس تحفے کو دیکھوں گا، یا کسٹمائز سے خود بنوائیں۔",
  },
  "A small teddy is inside some gifts. It is not sold on its own. Ask for a bouquet or a gift box and I will check the shop list.": {
    roman: "Kuch gifts ke andar chhota teddy hota hai. Yeh alag se nahi bikta. Bouquet ya gift box ka naam batayein, main shop ki list dekhoon ga.",
    ur: "کچھ تحائف کے اندر چھوٹا ٹیڈی ہوتا ہے۔ یہ الگ سے نہیں بکتا۔ بوکے یا گفٹ باکس کا نام بتائیں، میں شاپ کی فہرست دیکھوں گا۔",
  },
  "A handmade gift can differ a little from the photo in colour or arrangement. The gift page says so when that applies.": {
    roman: "Haath se bana gift rang ya sajawat mein tasveer se thora mukhtalif ho sakta hai. Jahan yeh hota hai, gift ke page par likha hota hai.",
    ur: "ہاتھ سے بنا تحفہ رنگ یا سجاوٹ میں تصویر سے تھوڑا مختلف ہو سکتا ہے۔ جہاں ایسا ہو، تحفے کے صفحے پر لکھا ہوتا ہے۔",
  },
  "The price on a gift page is the shop price. A custom request gets one price from the shop within 12 hours, and that is the price you pay.": {
    roman: "Gift ke page par jo qeemat hai wahi shop ki qeemat hai. Custom request ki ek qeemat shop 12 ghanton mein set karti hai, aur aap wahi adatay hain.",
    ur: "تحفے کے صفحے پر جو قیمت ہے وہی شاپ کی قیمت ہے۔ کسٹم درخواست کی ایک قیمت شاپ 12 گھنٹوں میں طے کرتی ہے، اور آپ وہی ادا کرتے ہیں۔",
  },
  "Cash on Delivery needs a 50 percent advance by JazzCash or Sadapay before dispatch. JazzCash and Sadapay orders are paid in full.": {
    roman: "Cash on Delivery mein dispatch se pehle JazzCash ya Sadapay se 50 percent advance dena hota hai. JazzCash aur Sadapay ke orders puri raqam mein ada hue hote hain.",
    ur: "کیش آن ڈیلیوری میں روانگی سے پہلے JazzCash یا Sadapay سے 50 فیصد ایڈوانس دینا ہوتا ہے۔ JazzCash اور Sadapay کے آرڈر پوری رقم میں ادا ہوتے ہیں۔",
  },
  "Cakes need at least 3 days of notice. Custom hamper deals need at least 1 week. A custom request is priced within 12 hours.": {
    roman: "Cake ke liye kam az kam 3 din pehle batana hota hai. Custom hamper deal ke liye kam az kam 1 hafta. Custom request ki qeemat 12 ghanton mein lagti hai.",
    ur: "کیک کے لیے کم از کم 3 دن پہلے بتانا ہوتا ہے۔ کسٹم ہیمپر ڈیل کے لیے کم از کم 1 ہفتہ۔ کسٹم درخواست کی قیمت 12 گھنٹوں میں لگتی ہے۔",
  },
  "Same-day delivery happens only when mini.wraps confirms it. Otherwise, standard delivery is estimated at 4 to 5 business days.": {
    roman: "Same-day delivery sirf tab hoti hai jab mini.wraps confirm kare. Warna aam delivery ka andaza 4 se 5 business days hai.",
    ur: "اسی دن کی ڈیلیوری صرف تب ہوتی ہے جب mini.wraps تصدیق کرے۔ ورنہ عام ڈیلیوری کا اندازہ 4 سے 5 کاروباری دن ہے۔",
  },
  "At checkout, enter that person's name, phone, and address. The gift can be delivered to someone else.": {
    roman: "Checkout par us shakhs ka naam, phone, aur address likhein. Gift kisi aur ko bheja ja sakta hai.",
    ur: "چیک آؤٹ پر اس شخص کا نام، فون، اور پتہ لکھیں۔ تحفہ کسی اور کو بھیجا جا سکتا ہے۔",
  },
  "Checkout does not ask for a delivery date. Standard delivery is estimated at 4 to 5 business days. Same-day delivery happens only when the shop confirms it.": {
    roman: "Checkout par delivery ki tareekh nahi choose hoti. Aam delivery ka andaza 4 se 5 business days hai. Same-day delivery sirf tab hoti hai jab shop confirm kare.",
    ur: "چیک آؤٹ پر ڈیلیوری کی تاریخ نہیں چنتی۔ عام ڈیلیوری کا اندازہ 4 سے 5 کاروباری دن ہے۔ اسی دن کی ڈیلیوری صرف تب ہوتی ہے جب شاپ تصدیق کرے۔",
  },
  "You can write the gift note without your name. The shop does not offer a fully anonymous delivery.": {
    roman: "Aap gift note apna naam likhe baghair likh sakte hain. Shop poori tarah bina naam ki delivery ka waada nahi karti.",
    ur: "آپ گفٹ نوٹ اپنا نام لکھے بغیر لکھ سکتے ہیں۔ شاپ پوری طرح بغیر نام کی ڈیلیوری کا وعدہ نہیں کرتی۔",
  },
  "Open Orders and then the order card. Tracking shows there when the shop has added it.": {
    roman: "Orders kholen, phir order ka card. Tracking wahan dikhti hai jab shop use add kare.",
    ur: "آرڈر کھولیں، پھر آرڈر کا کارڈ۔ ٹریکنگ وہیں دکھتی ہے جب شاپ اسے شامل کرے۔",
  },
  "To change the address, contact the shop before the gift is dispatched. Email manihameeral@gmail.com or Instagram @mini.wraps, from 10 AM to 10 PM.": {
    roman: "Address badalne ke liye gift dispatch hone se pehle shop se rabta karein. Email manihameeral@gmail.com ya Instagram @mini.wraps, subah 10 se raat 10 baje tak.",
    ur: "پتہ بدلنے کے لیے تحفہ روانہ ہونے سے پہلے شاپ سے رابطہ کریں۔ ای میل manihameeral@gmail.com یا Instagram @mini.wraps، صبح 10 سے رات 10 بجے تک۔",
  },
  "You can cancel within 24 hours of placing the order, before it is delivered, from the Orders page. To change the gifts, contact the shop before the gift is made.": {
    roman: "Order dene ke 24 ghanton ke andar, delivery se pehle, Orders page se cancel kar sakte hain. Gifts badalne ke liye gift banne se pehle shop se rabta karein.",
    ur: "آرڈر دینے کے 24 گھنٹوں کے اندر، ڈیلیوری سے پہلے، آرڈر کے صفحے سے منسوخ کر سکتے ہیں۔ تحفے بدلنے کے لیے تحفہ بننے سے پہلے شاپ سے رابطہ کریں۔",
  },
  "Open Orders to see the latest status. If it is late, email manihameeral@gmail.com or message Instagram @mini.wraps, from 10 AM to 10 PM.": {
    roman: "Latest status ke liye Orders kholen. Agar der ho, email manihameeral@gmail.com ya Instagram @mini.wraps par message karein, subah 10 se raat 10 baje tak.",
    ur: "تازہ صورتحال کے لیے آرڈر کھولیں۔ اگر دیر ہو، ای میل manihameeral@gmail.com یا Instagram @mini.wraps پر پیغام بھیجیں، صبح 10 سے رات 10 بجے تک۔",
  },
  "You can cancel within 24 hours of placing the order, before delivery. After the gift is being made, or after delivery, the payment is not refunded unless the gift arrives damaged. A damaged gift can be reported within 7 days.": {
    roman: "Order dene ke 24 ghanton ke andar, delivery se pehle, cancel kar sakte hain. Gift banne ke baad, ya delivery ke baad, payment wapas nahi hoti, siwaye is ke ke gift kharab pohanche. Kharab gift 7 din ke andar batayein.",
    ur: "آرڈر دینے کے 24 گھنٹوں کے اندر، ڈیلیوری سے پہلے، منسوخ کر سکتے ہیں۔ تحفہ بننے کے بعد، یا ڈیلیوری کے بعد، ادائیگی واپس نہیں ہوتی، سوائے اس کے کہ تحفہ خراب پہنچے۔ خراب تحفہ 7 دن کے اندر بتائیں۔",
  },
  "If the gift arrives damaged, report it within 7 days. Email manihameeral@gmail.com or Instagram @mini.wraps, from 10 AM to 10 PM.": {
    roman: "Agar gift kharab pohanche to 7 din ke andar batayein. Email manihameeral@gmail.com ya Instagram @mini.wraps, subah 10 se raat 10 baje tak.",
    ur: "اگر تحفہ خراب پہنچے تو 7 دن کے اندر بتائیں۔ ای میل manihameeral@gmail.com یا Instagram @mini.wraps، صبح 10 سے رات 10 بجے تک۔",
  },
  "Email manihameeral@gmail.com or Instagram @mini.wraps with the order details, from 10 AM to 10 PM. The shop will look at what was sent.": {
    roman: "Order ki tafseel ke sath email manihameeral@gmail.com ya Instagram @mini.wraps par batayein, subah 10 se raat 10 baje tak. Shop dekhe gi ke kya bheja gaya tha.",
    ur: "آرڈر کی تفصیل کے ساتھ ای میل manihameeral@gmail.com یا Instagram @mini.wraps پر بتائیں، صبح 10 سے رات 10 بجے تک۔ شاپ دیکھے گی کہ کیا بھیجا گیا تھا۔",
  },
  "If JazzCash or Sadapay is cancelled within 24 hours, before the gift is made, the full amount is sent back to the same number. The shop does not give a separate number of days for the refund to appear. Cash on delivery has nothing to return.": {
    roman: "Agar JazzCash ya Sadapay ka order 24 ghanton ke andar, gift banne se pehle, cancel ho, to poori raqam usi number par wapas jati hai. Refund kitne din mein nazar aaye, is ki alag muddat shop nahi batati. Cash on delivery mein wapas karne ko kuch nahi hota.",
    ur: "اگر JazzCash یا Sadapay کا آرڈر 24 گھنٹوں کے اندر، تحفہ بننے سے پہلے، منسوخ ہو، تو پوری رقم اسی نمبر پر واپس جاتی ہے۔ رقم کتنے دن میں نظر آئے، اس کی الگ مدت شاپ نہیں بتاتی۔ کیش آن ڈیلیوری میں واپس کرنے کو کچھ نہیں ہوتا۔",
  },
  "Sign in with the same email you used. A Google account has to use Google. If the password will not work, there is no reset email. Contact manihameeral@gmail.com.": {
    roman: "Usi email se sign in karein jis se account bana tha. Google account Google se hi khulta hai. Agar password na chale to reset ki email nahi jati. manihameeral@gmail.com par rabta karein.",
    ur: "اسی ای میل سے سائن ان کریں جس سے اکاؤنٹ بنا تھا۔ گوگل اکاؤنٹ گوگل سے ہی کھلتا ہے۔ اگر پاس ورڈ نہ چلے تو ری سیٹ کی ای میل نہیں جاتی۔ manihameeral@gmail.com پر رابطہ کریں۔",
  },
  "Open the gift and tap Add to cart. An out of stock gift will not add. A custom draft adds only after the shop sets the price.": {
    roman: "Gift kholen aur Add to cart dabayein. Jo gift stock mein nahi, woh add nahi hota. Custom draft tab add hota hai jab shop qeemat laga de.",
    ur: "تحفہ کھولیں اور Add to cart دبائیں۔ جو تحفہ اسٹاک میں نہیں، وہ شامل نہیں ہوتا۔ کسٹم ڈرافٹ تب شامل ہوتا ہے جب شاپ قیمت لگا دے۔",
  },
  "Open the cart from the bag icon. Use Remove, or bring the quantity down to zero.": {
    roman: "Bag ke icon se cart kholen. Remove dabayein, ya quantity zero kar dein.",
    ur: "بیگ کے نشان سے کارٹ کھولیں۔ Remove دبائیں، یا تعداد صفر کر دیں۔",
  },
  "This chat cannot transfer you to a person. Email manihameeral@gmail.com or Instagram @mini.wraps, from 10 AM to 10 PM.": {
    roman: "Ye chat aapko kisi insaan tak nahi pohanchati. Email manihameeral@gmail.com ya Instagram @mini.wraps, subah 10 se raat 10 baje tak.",
    ur: "یہ چیٹ آپ کو کسی انسان تک نہیں پہنچاتی۔ ای میل manihameeral@gmail.com یا Instagram @mini.wraps، صبح 10 سے رات 10 بجے تک۔",
  },
  "Sign in so your own orders can be read. For a person at the shop, share the order number and the email on the account.": {
    roman: "Sign in karein taake aapke apne orders parhe ja sakein. Shop ke bande ko order number aur account ki email batayein.",
    ur: "سائن ان کریں تاکہ آپ کے اپنے آرڈر پڑھے جا سکیں۔ شاپ والے کو آرڈر نمبر اور اکاؤنٹ کی ای میل بتائیں۔",
  },
  "There is no anniversary category. Birthday gifts, bouquets, and a custom hamper can be used, or WrapWise can suggest one.": {
    roman: "Anniversary ki alag category nahi. Birthday gifts, bouquets, ya custom hamper le sakte hain, ya WrapWise se mashwara le sakte hain.",
    ur: "سالانہ دن کی الگ کیٹیگری نہیں۔ برتھ ڈے کے تحفے، بوکے، یا کسٹم ہیمپر لے سکتے ہیں، یا WrapWise سے مشورہ لے سکتے ہیں۔",
  },
  "Open Customize to choose flowers, chocolates, ribbon, wrapping, and add-ons, and to write a message. You can also attach photos. The shop sets one price within 12 hours.": {
    roman: "Customize kholen. Wahan phool, chocolates, ribbon, wrapping, aur add-ons chunein, aur message likhein. Photos bhi laga sakte hain. Shop 12 ghanton mein ek qeemat lagati hai.",
    ur: "کسٹمائز کھولیں۔ وہاں پھول، چاکلیٹ، ربن، لپیٹ، اور اضافے چنیں، اور پیغام لکھیں۔ تصاویر بھی لگا سکتے ہیں۔ شاپ 12 گھنٹوں میں ایک قیمت لگاتی ہے۔",
  },
  "On Customize, each choice is yours, and the shop sets one selling price within 12 hours. There is no extra fee listed beyond that price.": {
    roman: "Customize par har choice aapki hoti hai, aur shop 12 ghanton mein ek selling price lagati hai. Us qeemat ke ilawa koi alag fee nahi likhi.",
    ur: "کسٹمائز پر ہر پسند آپ کی ہوتی ہے، اور شاپ 12 گھنٹوں میں ایک فروخت کی قیمت لگاتی ہے۔ اس قیمت کے علاوہ کوئی الگ فیس نہیں لکھی۔",
  },
  "There is no offer listed right now.": {
    roman: "Abhi koi deal listed nahi.",
    ur: "ابھی کوئی ڈیل درج نہیں۔",
  },
  "Open the gift page. What is inside is listed there. Tell me the gift name and I will read it from the shop.": {
    roman: "Gift ka page kholen. Andar kya hai wahan likha hota hai. Gift ka naam batayein, main shop se parh doon ga.",
    ur: "تحفے کا صفحہ کھولیں۔ اندر کیا ہے وہاں لکھا ہوتا ہے۔ تحفے کا نام بتائیں، میں شاپ سے پڑھ دوں گا۔",
  },
  "Open the gift page to see its photos. Tell me the gift name if you want me to point you to that gift.": {
    roman: "Photos ke liye gift ka page kholen. Gift ka naam batayein to main usi gift ki taraf le chaloon.",
    ur: "تصاویر کے لیے تحفے کا صفحہ کھولیں۔ تحفے کا نام بتائیں تو میں اسی تحفے کی طرف لے چلوں۔",
  },
  "Tell me a gift name or a category, such as gift boxes or bouquets, and I will use the price and stock from the shop.": {
    roman: "Gift ka naam ya category batayein, jaise gift boxes ya bouquets. Main shop ki qeemat aur stock use karoon ga.",
    ur: "تحفے کا نام یا کیٹیگری بتائیں، جیسے گفٹ باکس یا بوکے۔ میں شاپ کی قیمت اور اسٹاک استعمال کروں گا۔",
  },
  "Sign in to see your own orders. I can then tell you the status, when it changed, and whether you can still cancel.": {
    roman: "Apne orders dekhne ke liye sign in karein. Phir main status, tabdeeli ka waqt, aur cancel ho sakta hai ya nahi, bata sakta hoon.",
    ur: "اپنے آرڈر دیکھنے کے لیے سائن ان کریں۔ پھر میں صورتحال، تبدیلی کا وقت، اور منسوخی ممکن ہے یا نہیں، بتا سکتا ہوں۔",
  },
  "You do not have an order yet. After you place one, its status shows on the Orders page.": {
    roman: "Abhi aapka koi order nahi. Order dene ke baad status Orders page par dikhega.",
    ur: "ابھی آپ کا کوئی آرڈر نہیں۔ آرڈر دینے کے بعد صورتحال آرڈر کے صفحے پر دکھے گی۔",
  },
  "If you paid by JazzCash or Sadapay and cancel within 24 hours, before the gift is made, the full amount is sent back to the same number. Cash on delivery has nothing to return.": {
    roman: "Agar JazzCash ya Sadapay se ada kiya aur 24 ghanton ke andar, gift banne se pehle, cancel kiya, to poori raqam usi number par wapas jati hai. Cash on delivery mein wapas karne ko kuch nahi hota.",
    ur: "اگر JazzCash یا Sadapay سے ادا کیا اور 24 گھنٹوں کے اندر، تحفہ بننے سے پہلے، منسوخ کیا، تو پوری رقم اسی نمبر پر واپس جاتی ہے۔ کیش آن ڈیلیوری میں واپس کرنے کو کچھ نہیں ہوتا۔",
  },
  "Email manihameeral@gmail.com or message Instagram @mini.wraps, from 10 AM to 10 PM.": {
    roman: "Email manihameeral@gmail.com ya Instagram @mini.wraps par message karein, subah 10 se raat 10 baje tak.",
    ur: "ای میل manihameeral@gmail.com یا Instagram @mini.wraps پر پیغام بھیجیں، صبح 10 سے رات 10 بجے تک۔",
  },
  "WrapWise is the gift quiz. It suggests two gifts from the shop and two original ideas that are not sold here. This chat looks up the shop and your own orders.": {
    roman: "WrapWise gift quiz hai. Yeh shop se 2 gifts aur 2 aise ideas batata hai jo yahan nahi bikte. Ye chat shop aur aapke apne orders dekhti hai.",
    ur: "WrapWise تحفے کا کوئز ہے۔ یہ شاپ سے 2 تحفے اور 2 ایسے خیالات بتاتا ہے جو یہاں نہیں بکتے۔ یہ چیٹ شاپ اور آپ کے اپنے آرڈر دیکھتی ہے۔",
  },
  "Open Customize to build a hamper. Pick flowers, chocolates, ribbon, and add-ons, write a message, and attach photos if you want them printed. The price of each choice is on that page.": {
    roman: "Customize kholen aur hamper banayein. Phool, chocolates, ribbon, aur add-ons chunein, message likhein, aur print ke liye photos laga sakte hain. Har choice ki qeemat usi page par hai.",
    ur: "کسٹمائز کھولیں اور ہیمپر بنائیں۔ پھول، چاکلیٹ، ربن، اور اضافے چنیں، پیغام لکھیں، اور پرنٹ کے لیے تصاویر لگا سکتے ہیں۔ ہر پسند کی قیمت اسی صفحے پر ہے۔",
  },
  "You can browse without an account. Sign in, or create an account, before checkout and before your orders will show.": {
    roman: "Bina account ke dekh sakte hain. Checkout se pehle, aur orders dekhne se pehle, sign in karein ya naya account banayein.",
    ur: "بغیر اکاؤنٹ دیکھ سکتے ہیں۔ چیک آؤٹ سے پہلے، اور آرڈر دیکھنے سے پہلے، سائن ان کریں یا نیا اکاؤنٹ بنائیں۔",
  },
  "Add a gift to the cart, then open Checkout. Sign in, enter the delivery address and a postal code for that city, and choose JazzCash, Sadapay, or Cash on Delivery.": {
    roman: "Gift cart mein dalein, phir Checkout kholen. Sign in karein, address aur us shehar ka postal code likhein, aur JazzCash, Sadapay, ya Cash on Delivery chunein.",
    ur: "تحفہ کارٹ میں ڈالیں، پھر چیک آؤٹ کھولیں۔ سائن ان کریں، پتہ اور اس شہر کا پوسٹل کوڈ لکھیں، اور JazzCash، Sadapay، یا کیش آن ڈیلیوری چنیں۔",
  },
  "The terms, privacy policy, and shipping policy are in the FAQ. The full privacy page is there too.": {
    roman: "Sharaait, privacy policy, aur shipping policy FAQ mein hain. Mukammal privacy page bhi wahin hai.",
    ur: "شرائط، پرائیویسی پالیسی، اور شپنگ پالیسی سوالات کے صفحے میں ہیں۔ مکمل پرائیویسی کا صفحہ بھی وہیں ہے۔",
  },
  "mini.wraps is Maniha Meeral's gift shop. You browse gifts, customize a hamper, or ask WrapWise for an idea. Then you check out, and you can follow the order once you are signed in.": {
    roman: "mini.wraps Maniha Meeral ki gift shop hai. Aap gifts dekh sakte hain, hamper customize kar sakte hain, ya WrapWise se idea le sakte hain. Phir checkout karein, aur sign in ke baad order ki surat e haal dekh sakte hain.",
    ur: "mini.wraps منیحہ میرل کی گفٹ شاپ ہے۔ آپ تحفے دیکھ سکتے ہیں، ہیمپر کسٹمائز کر سکتے ہیں، یا WrapWise سے خیال لے سکتے ہیں۔ پھر چیک آؤٹ کریں، اور سائن ان کے بعد آرڈر کی صورتحال دیکھ سکتے ہیں۔",
  },
  "The bag icon opens your cart. From there you can go to checkout when you are signed in.": {
    roman: "Bag ka icon cart kholta hai. Sign in ke baad wahan se checkout kar sakte hain.",
    ur: "بیگ کا نشان کارٹ کھولتا ہے۔ سائن ان کے بعد وہاں سے چیک آؤٹ کر سکتے ہیں۔",
  },
  "Profile is your Account Centre. It has personal details, dark mode, your orders, your wishlist, the FAQ, contact, and sign out.": {
    roman: "Profile aapka Account Centre hai. Is mein personal details, dark mode, orders, wishlist, FAQ, contact, aur sign out hai.",
    ur: "پروفائل آپ کا اکاؤنٹ سینٹر ہے۔ اس میں ذاتی تفصیل، ڈارک موڈ، آرڈر، پسندیدہ، سوالات، رابطہ، اور سائن آؤٹ ہے۔",
  },
  "Open Profile, then Personal details. You can change your profile picture there. If this account has a password, Change password is on that page. A Google account has no password on mini.wraps.": {
    roman: "Profile kholen, phir Personal details. Wahan profile picture badal sakte hain. Agar account par password hai to Change password usi page par hai. Google account ka yahan password nahi hota.",
    ur: "پروفائل کھولیں، پھر ذاتی تفصیل۔ وہاں پروفائل تصویر بدل سکتے ہیں۔ اگر اکاؤنٹ پر پاس ورڈ ہے تو پاس ورڈ تبدیل کرنا اسی صفحے پر ہے۔ گوگل اکاؤنٹ کا یہاں پاس ورڈ نہیں ہوتا۔",
  },
  "Dark mode is on your Profile. It stays in this browser.": {
    roman: "Dark mode Profile par hai. Yeh isi browser mein rehta hai.",
    ur: "ڈارک موڈ پروفائل پر ہے۔ یہ اسی براؤزر میں رہتا ہے۔",
  },
  "Tap the heart on a gift to save it. Your saved gifts are on the Wishlist, and also under Profile.": {
    roman: "Gift par dil ka nishaan dabayein. Saved gifts Wishlist par hain, aur Profile ke andar bhi.",
    ur: "تحفے پر دل کا نشان دبائیں۔ محفوظ تحفے پسندیدہ میں ہیں، اور پروفائل کے اندر بھی۔",
  },
  "There is no coupon code listed right now. The coupon box at checkout can be left empty.": {
    roman: "Abhi koi coupon code listed nahi. Checkout ka coupon box khali chhor sakte hain.",
    ur: "ابھی کوئی کوپن کوڈ درج نہیں۔ چیک آؤٹ کا کوپن خانہ خالی چھوڑ سکتے ہیں۔",
  },
  "Enter it at checkout.": {
    roman: "Ise checkout par likhein.",
    ur: "اسے چیک آؤٹ پر لکھیں۔",
  },
  "If you do not have a code, leave that box empty and place the order.": {
    roman: "Agar code na ho to woh box khali chhor kar order de dein.",
    ur: "اگر کوڈ نہ ہو تو وہ خانہ خالی چھوڑ کر آرڈر دے دیں۔",
  },
  "A code that is not listed is not applied.": {
    roman: "Jo code listed nahi, woh lagta nahi.",
    ur: "جو کوڈ درج نہیں، وہ لگتا نہیں۔",
  },
  "You can still cancel it from Orders.": {
    roman: "Aap ise abhi Orders se cancel kar sakte hain.",
    ur: "آپ اسے ابھی آرڈر سے منسوخ کر سکتے ہیں۔",
  },
  "It can no longer be cancelled in the app.": {
    roman: "Ab ise app mein cancel nahi kar sakte.",
    ur: "اب اسے ایپ میں منسوخ نہیں کر سکتے۔",
  },
  "Checkout checks the code against the city before the order is confirmed.": {
    roman: "Checkout order confirm karne se pehle code ko shehar se milata hai.",
    ur: "چیک آؤٹ آرڈر کی تصدیق سے پہلے کوڈ کو شہر سے ملاتا ہے۔",
  },
  "Delivery is charged separately from the gift price.": {
    roman: "Delivery gift ki qeemat se alag charge hoti hai.",
    ur: "ڈیلیوری تحفے کی قیمت سے الگ چارج ہوتی ہے۔",
  },
  "Checkout confirms the order only when the postal code belongs to that city on the Pakistan Post list.": {
    roman: "Checkout order tabhi confirm karta hai jab postal code us shehar ka ho, Pakistan Post ki list ke mutabiq.",
    ur: "چیک آؤٹ آرڈر تب ہی تصدیق کرتا ہے جب پوسٹل کوڈ اس شہر کا ہو، پاکستان پوسٹ کی فہرست کے مطابق۔",
  },
  "mini.wraps is a gift shop. Browse the shop, customize a hamper, or use WrapWise for an idea. Sign in to check out and to see your orders. Ask me how any page works, or ask for a gift, shipping, or your own order.": {
    roman: "mini.wraps ek gift shop hai. Shop dekhein, hamper customize karein, ya WrapWise se idea lein. Checkout aur orders ke liye sign in karein. Kisi page, gift, shipping, ya apne order ke bare mein pooch sakte hain.",
    ur: "mini.wraps ایک گفٹ شاپ ہے۔ شاپ دیکھیں، ہیمپر کسٹمائز کریں، یا WrapWise سے خیال لیں۔ چیک آؤٹ اور آرڈر کے لیے سائن ان کریں۔ کسی صفحے، تحفے، شپنگ، یا اپنے آرڈر کے بارے میں پوچھ سکتے ہیں۔",
  },
};

function fill(template: string, values: string[]) {
  return template.replace(/\$(\d)/g, (_, index: string) => values[Number(index)] ?? "");
}

const PATTERNS: Array<{ re: RegExp; roman: string; ur: string }> = [
  {
    re: /^Shipping is (Rs [\d,]+)\. It is free from (Rs [\d,]+)\. Standard delivery is estimated at 4 to 5 business days\.$/,
    roman: "Shipping $0 hai. $1 ya us se zyada par shipping free hai. Aam delivery ka andaza 4 se 5 business days hai.",
    ur: "شپنگ $0 ہے۔ $1 یا اس سے زیادہ پر شپنگ مفت ہے۔ عام ڈیلیوری کا اندازہ 4 سے 5 کاروباری دن ہے۔",
  },
  {
    re: /^Shipping is (Rs [\d,]+)\.$/,
    roman: "Shipping $0 hai.",
    ur: "شپنگ $0 ہے۔",
  },
  {
    re: /^It is free from (Rs [\d,]+)\.$/,
    roman: "$0 ya us se zyada par shipping free hai.",
    ur: "$0 یا اس سے زیادہ پر شپنگ مفت ہے۔",
  },
  {
    re: /^Standard delivery is estimated at 4 to 5 business days\.$/,
    roman: "Aam delivery ka andaza 4 se 5 business days hai.",
    ur: "عام ڈیلیوری کا اندازہ 4 سے 5 کاروباری دن ہے۔",
  },
  {
    re: /^You can pay by JazzCash, Sadapay, or Cash on Delivery\.$/,
    roman: "Aap JazzCash, Sadapay, ya Cash on Delivery se adaigi kar sakte hain.",
    ur: "آپ JazzCash، Sadapay، یا کیش آن ڈیلیوری سے ادائیگی کر سکتے ہیں۔",
  },
  {
    re: /^JazzCash and Sadapay go to ([^,]+), ([^.]+)\.$/,
    roman: "JazzCash aur Sadapay $0, $1 par jati hain.",
    ur: "JazzCash اور Sadapay $0، $1 پر جاتی ہیں۔",
  },
  {
    re: /^Cash on Delivery needs a 50 percent advance before dispatch\.$/,
    roman: "Cash on Delivery mein dispatch se pehle 50 percent advance dena hota hai.",
    ur: "کیش آن ڈیلیوری میں روانگی سے پہلے 50 فیصد ایڈوانس دینا ہوتا ہے۔",
  },
  {
    re: /^The shop has (\d+) gifts: (.+)\.$/,
    roman: "Shop mein $0 gifts hain: $1.",
    ur: "شاپ میں $0 تحفے ہیں: $1۔",
  },
  {
    re: /^The shop has (.+)\. Ask for a gift by name and I will give its price and stock\. WrapWise can invent an idea if you want something custom\.$/,
    roman: "Shop mein $0 hain. Gift ka naam batayein, main qeemat aur stock bata doon ga. Custom idea ke liye WrapWise hai.",
    ur: "شاپ میں $0 ہیں۔ تحفے کا نام بتائیں، میں قیمت اور اسٹاک بتا دوں گا۔ کسٹم خیال کے لیے WrapWise ہے۔",
  },
  {
    re: /^There is no (.+) in stock right now\.$/,
    roman: "Abhi koi $0 stock mein nahi.",
    ur: "ابھی کوئی $0 اسٹاک میں نہیں۔",
  },
  {
    re: /^([^.]*) include ([^.]+)\.$/,
    roman: "$0 mein $1 shamil hain.",
    ur: "$0 میں $1 شامل ہیں۔",
  },
  {
    re: /^The lowest price for a ([^.]+) is (Rs [\d,]+)\.$/,
    roman: "$0 ki sab se kam qeemat $1 hai.",
    ur: "$0 کی سب سے کم قیمت $1 ہے۔",
  },
  {
    re: /^The highest price for a ([^.]+) is (Rs [\d,]+)\.$/,
    roman: "$0 ki sab se zyada qeemat $1 hai.",
    ur: "$0 کی سب سے زیادہ قیمت $1 ہے۔",
  },
  {
    re: /^(.+) is (Rs [\d,]+) and in stock\.$/,
    roman: "$0 ki qeemat $1 hai, aur yeh stock mein hai.",
    ur: "$0 کی قیمت $1 ہے، اور یہ اسٹاک میں ہے۔",
  },
  {
    re: /^(.+) are each (Rs [\d,]+) and in stock\.$/,
    roman: "$0 har ek $1 ka hai, aur stock mein hai.",
    ur: "$0 ہر ایک $1 کا ہے، اور اسٹاک میں ہے۔",
  },
  {
    re: /^(.+) includes (.+)\.$/,
    roman: "$0 mein $1 shamil hain.",
    ur: "$0 میں $1 شامل ہیں۔",
  },
  {
    re: /^(.+?) is (Rs [\d,]+), (\d+) in stock\.$/,
    roman: "$0 ki qeemat $1 hai, aur $2 stock mein hain.",
    ur: "$0 کی قیمت $1 ہے، اور $2 اسٹاک میں ہیں۔",
  },
  {
    re: /^(.+?) is (Rs [\d,]+), in stock\.$/,
    roman: "$0 ki qeemat $1 hai, aur yeh stock mein hai.",
    ur: "$0 کی قیمت $1 ہے، اور یہ اسٹاک میں ہے۔",
  },
  {
    re: /^(.+?) is (Rs [\d,]+), out of stock\.$/,
    roman: "$0 ki qeemat $1 hai, lekin yeh stock mein nahi.",
    ur: "$0 کی قیمت $1 ہے، لیکن یہ اسٹاک میں نہیں۔",
  },
  {
    re: /^(.+?) is (Rs\.?\s[\d,]+)\.$/,
    roman: "$0 ki qeemat $1 hai.",
    ur: "$0 کی قیمت $1 ہے۔",
  },
  {
    re: /^(.+?), (Rs\.?\s[\d,]+)\.$/,
    roman: "$0 ki qeemat $1 hai.",
    ur: "$0 کی قیمت $1 ہے۔",
  },
  {
    re: /^(.+) is listed on the offer page\.$/,
    roman: "$0 deal ke page par hai.",
    ur: "$0 ڈیل کے صفحے پر ہے۔",
  },
  {
    re: /^The coupon code is (.+)\.$/,
    roman: "Coupon code yeh hai: $0.",
    ur: "کوپن کوڈ یہ ہے: $0۔",
  },
  {
    re: /^(.+) \(([A-Za-z0-9]+)\) is ([^,]+), placed (.+)\.$/,
    roman: "$0 ($1) ka status $2 hai. Order $3 ko diya gaya.",
    ur: "$0 ($1) کی صورتحال $2 ہے۔ آرڈر $3 کو دیا گیا۔",
  },
];

function speakSentence(language: Exclude<ShopLanguage, "en">, sentence: string) {
  const exact = EXACT[sentence];
  if (exact) return exact[language];
  for (const pattern of PATTERNS) {
    const match = sentence.match(pattern.re);
    if (!match) continue;
    const values = match.slice(1);
    if (pattern.re.source.startsWith("^([^.]*) include")) {
      values[1] = values[1].replace(/, and /g, language === "ur" ? "، اور " : " aur ").replace(/ and /g, language === "ur" ? " اور " : " aur ");
    }
    if (pattern.re.source.startsWith("^The coupon code is")) {
      values[0] = values[0].replace(/ is (\d+ percent off)/g, language === "ur" ? " پر $1" : " se $1");
    }
    return fill(pattern[language], values);
  }
  return null;
}

export function speakAnswer(language: ShopLanguage, answer: string) {
  if (language === "en") return answer;
  if (EXACT[answer]) return EXACT[answer][language];
  const sentences = answer
    .replaceAll("Rs.", "Rs")
    .split(/(?<=\.)\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
  if (!sentences.length) return null;
  const spoken = sentences.map((sentence) => speakSentence(language, sentence));
  if (spoken.some((sentence) => !sentence)) return null;
  return spoken.join(" ");
}

export function mostlyEnglish(answer: string) {
  const words = answer.toLowerCase().match(/[a-z']+/g) ?? [];
  if (!words.length) return false;
  const english = new Set(["the", "is", "are", "your", "you", "and", "with", "from", "this", "that", "have", "has", "can", "will", "for", "not", "was", "were"]);
  const roman = new Set(["hai", "hain", "hoon", "aap", "kaise", "kahan", "kahaan", "mein", "nahi", "nahin", "ke", "ki", "ka", "se", "par", "ko", "liye", "sakta", "sakte", "sakti", "chahiye", "kya", "kar", "karte"]);
  let en = 0;
  let ur = 0;
  for (const word of words) {
    if (english.has(word)) en += 1;
    if (roman.has(word)) ur += 1;
  }
  return en > ur;
}
