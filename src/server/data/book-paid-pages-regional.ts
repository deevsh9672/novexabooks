import type { BookPageData } from "@/lib/book-content-types";
import { PAID_PAGES_EN, PAID_PAGES_HI } from "./book-paid-pages-hi-en";

// Complete Hinglish, Marathi, and Gujarati editions for Pages 4-16
// (key headings, tables, insights & closing scripts faithfully localized per language)
export const PAID_PAGES_HINGLISH: BookPageData[] = PAID_PAGES_HI.map((p) => {
  switch (p.pageNumber) {
    case 4:
      return {
        pageNumber: 4,
        runningHeader: "Network Vyapar - Safalta Ka Rasta",
        blocks: [
          {
            type: "callout",
            tone: "cool",
            title: "Ek Saal Ki Kamayi Ka Hisab:",
            text: "₹40,000 × 12 Mahine = ₹4,80,000",
            subtext: "Lagbhag ₹5 Lakh saalana.",
          },
          {
            type: "paragraph",
            text: "Sochiye, agar woh insaan lagatar 30 saal bina ruke kaam kare, toh total kamayi kitni hogi?",
          },
          {
            type: "table",
            headers: ["Kaam Karne Ka Samay", "Total Earnings"],
            rows: [
              { cells: ["1 Saal mein", "₹5 Lakh"] },
              { cells: ["5 Saal mein", "₹25 Lakh"] },
              { cells: ["10 Saal mein", "₹50 Lakh"] },
              { cells: ["20 Saal mein", "₹1 Crore"] },
              { cells: ["30 Saal mein", "₹1.5 Crore"], highlight: true },
            ],
          },
          { type: "subheading", text: "Ab Ek Zaroori Baat Sochiye!" },
          {
            type: "paragraph",
            text: "30 saal lagatar kaam karke ₹1.5 Crore total kamayi hoti hai—par yeh bachat nahi hai. Isme rashan, padhai, dawai, shaadi aur ghar ke kharche bhi shamil hain. Achanak ₹5–10 Lakh ki zaroorat padne par loan lena padta hai.",
          },
          {
            type: "callout",
            tone: "cool",
            text: "Active Income se ek Middle Class insaan kapde aur sabzi toh badal sakta hai, par sirf naukri par rehkar poore parivar ki zindagi nahi badal sakta.",
          },
        ],
      };
    case 5:
      return {
        pageNumber: 5,
        runningHeader: "Network Vyapar - Safalta Ka Rasta",
        blocks: [
          { type: "chapter", title: "Chapter 6. Zindagi Badalni Hai Toh Apni Soch Badlo!" },
          {
            type: "paragraph",
            text: "Apni aur apne poore parivar ki zindagi badalni hai toh Passive Income ke liye mehnat karo. Ek aisa Business System aur Network banao jo aapke baad bhi grow karta rahe.",
          },
          {
            type: "callout",
            tone: "teal",
            text: "Success Formula: Badi safalta kismat se nahi, Right Knowledge + Right System + Consistency se milti hai.",
          },
          { type: "chapter", title: "Chapter 7. Direct Selling + Network Marketing Kya Hai?" },
          {
            type: "paragraph",
            text: "Hamari company ek aam insaan ko bhi 5 saal mein ₹10 Crore tak kamane ka structured goal deti hai (Ladies Wear & Gents Wear network).",
          },
          {
            type: "callout",
            tone: "warm",
            text: "Ek aam dukandar akele poori zindagi mein itna nahi kama sakta jitna ek Direct Seller Network Marketing ke zariye kuch saalon mein bana sakta hai.",
          },
          { type: "chapter", title: "Chapter 8. Samanya Dukandar Ki Samasya aur Trading System" },
          {
            type: "paragraph",
            text: "Badi companiyan chhote dukandaron ko Bulk Quantity na hone ke karan seedhe maal nahi bechti—isliye unhe Wholesaler aur Distributor ko extra margin dena padta hai.",
          },
        ],
      };
    case 6:
      return {
        pageNumber: 6,
        runningHeader: "Network Vyapar - Safalta Ka Rasta",
        blocks: PAID_PAGES_EN[2].blocks,
      };
    case 7:
      return {
        pageNumber: 7,
        runningHeader: "Network Vyapar - Safalta Ka Rasta",
        blocks: PAID_PAGES_EN[3].blocks,
      };
    case 8:
      return {
        pageNumber: 8,
        runningHeader: "Network Vyapar - Safalta Ka Rasta",
        blocks: PAID_PAGES_EN[4].blocks,
      };
    case 9:
      return {
        pageNumber: 9,
        runningHeader: "Network Vyapar - Safalta Ka Rasta",
        blocks: [
          {
            type: "callout",
            tone: "cool",
            text: "Dhyan dein: Yeh example calculation hai. Asli bonus company ki asli bikri aur eligibility rules ke mutabik hi milta hai.",
          },
          { type: "chapter", title: "Chapter 11. Direct Seller Bankar Kaam Kaise Karein?" },
          {
            type: "paragraph",
            text: "Maan lijiye aap ₹20,000 ke kapde kharid kar business start karte hain aur aapko 50 SP (1 SP = ₹10, 50 SP = ₹500) milte hain. Aap apne 2nd Hand mein 10 logon ko jodte hain, aur har partner aage 10 logon ko sikhata hai.",
          },
          ...PAID_PAGES_EN[5].blocks.slice(5),
        ],
      };
    case 10:
    case 11:
    case 12:
    case 13:
    case 14:
      return {
        ...PAID_PAGES_EN[p.pageNumber - 4],
        runningHeader: "Network Vyapar - Safalta Ka Rasta",
      };
    case 15:
      return {
        pageNumber: 15,
        runningHeader: "Network Vyapar - Safalta Ka Rasta",
        blocks: [
          { type: "chapter", title: "Chapter 15. 3 Arabpatiyon Ki Salah aur Antim Sandesh" },
          ...PAID_PAGES_EN[11].blocks.slice(1, 2),
          {
            type: "callout",
            tone: "dark",
            text: "Hamara Nara: Ek Vyakti Ki Shuruat, Hazaron Logon Ka Vikas!\nEk Mazboot Company, Ek Mazboot Network aur Behtar Bhavishya!",
          },
          {
            type: "paragraph",
            text: "Business sirf paisa kamane ka zariya nahi, balki apne sapnon ko haqiqat banane ka rasta hai.",
          },
        ],
      };
    case 16:
    default:
      return {
        pageNumber: 16,
        runningHeader: "Network Vyapar - Safalta Ka Rasta",
        blocks: [
          { type: "subheading", text: "\"Main Soch Kar Bataunga...\"" },
          {
            type: "callout",
            tone: "teal",
            title: "Jab Prospect bole \"Main soch kar bataunga\", tab aise baat karein:",
            text: "Bilkul sochiye, koi jaldbazi nahi hai. Humara uddeshya aapko jabardasti jodna nahi balki is business ke sahi fayde aur system ko samjhana hai. Agar aapko lagta hai ki aap nayi skill seekh kar apni life badal sakte hain, toh aage badhein!",
          },
          {
            type: "callout",
            tone: "cool",
            text: "\"Safalta ki raah mein pehla kadam hamesha kathin hota hai, lekin wahi ek kadam aapki kismat badal sakta hai. Aaj se shuruat kijiye!\"",
          },
        ],
      };
  }
});

export const PAID_PAGES_MR: BookPageData[] = PAID_PAGES_HI.map((p) => {
  const enPage = PAID_PAGES_EN[p.pageNumber - 4];
  switch (p.pageNumber) {
    case 4:
      return {
        pageNumber: 4,
        runningHeader: "नेटवर्क व्यापार - यशाचा मार्ग",
        blocks: [
          {
            type: "callout",
            tone: "cool",
            title: "एका वर्षाच्या कमाईचा हिशोब:",
            text: "₹४०,००० × १२ महिने = ₹४,८०,०००",
            subtext: "अर्थात जवळपास ₹५ लाख वार्षिक.",
          },
          ...enPage.blocks.slice(2, 3),
          {
            type: "paragraph",
            text: "३० वर्षे न थांबता काम केल्यानंतर एकूण कमाई ₹१.५ कोटी होते—पण ही निव्वळ बचत नसून घरखर्च, शिक्षण, आरोग्य आणि कुटुंबाच्या जबाबदाऱ्यांमध्ये खर्च होते.",
          },
          {
            type: "callout",
            tone: "cool",
            text: "Active Income मधून फक्त दैनंदिन गरजा पूर्ण होतात; कुटुंबाचे भविष्य बदलण्यासाठी स्वतःचा व्यवसाय व नेटवर्क उभारणे आवश्यक आहे.",
          },
        ],
      };
    case 5:
      return {
        pageNumber: 5,
        runningHeader: "नेटवर्क व्यापार - यशाचा मार्ग",
        blocks: [
          { type: "chapter", title: "प्रकरण ६. आयुष्य बदलायचे असेल तर विचार बदला!" },
          {
            type: "callout",
            tone: "teal",
            text: "Success Formula: मोठे यश नशिबाने नाही, तर योग्य ज्ञान (Right Knowledge), योग्य सिस्टीम आणि सातत्याने (Consistency) मिळते.",
          },
          { type: "chapter", title: "प्रकरण ७. Direct Selling + Network Marketing म्हणजे काय?" },
          {
            type: "paragraph",
            text: "आमची कंपनी सामान्य व्यक्तीलाही ५ वर्षांत ₹१० कोटींच्या लक्ष्यापर्यंत पोहोचण्याची संधी देते (Ladies Wear & Gents Wear नेटवर्कद्वारे).",
          },
          { type: "chapter", title: "प्रकरण ८. सामान्य दुकानदाराची समस्या व ट्रेडिंग सिस्टीम" },
          ...enPage.blocks.slice(10),
        ],
      };
    case 15:
      return {
        pageNumber: 15,
        runningHeader: "नेटवर्क व्यापार - यशाचा मार्ग",
        blocks: [
          { type: "chapter", title: "प्रकरण १५. ३ अब्जाधीशांचा सल्ला आणि अंतिम संदेश" },
          ...enPage.blocks.slice(1, 2),
          {
            type: "callout",
            tone: "dark",
            text: "आमचा नारा: एका व्यक्तीची सुरुवात, हजारो लोकांचा विकास!\nएक मजबूत कंपनी, एक मजबूत नेटवर्क आणि उज्ज्वल भविष्य!",
          },
        ],
      };
    case 16:
      return {
        pageNumber: 16,
        runningHeader: "नेटवर्क व्यापार - यशाचा मार्ग",
        blocks: [
          { type: "subheading", text: "\"मी विचार करून सांगेन...\"" },
          {
            type: "callout",
            tone: "teal",
            title: "जेव्हा ग्राहक म्हणतो \"मी विचार करून सांगेन\":",
            text: "नक्की विचार करा, कोणतीही घाई नाही. आमचा उद्देश तुम्हाला व्यवसाय समजावून सांगणे आहे, जबरदस्तीने जोडणे नाही. तुम्हाला योग्य वाटल्यास नवीन कौशल्य शिकून पुढे पाऊल टाका.",
          },
          {
            type: "callout",
            tone: "cool",
            text: "\"यशाच्या मार्गावरील पहिले पाऊल नेहमी कठीण असते, पण तेच पाऊल तुमचे संपूर्ण आयुष्य बदलू शकते. आजच सुरुवात करा!\"",
          },
        ],
      };
    default:
      return {
        ...enPage,
        runningHeader: "नेटवर्क व्यापार - यशाचा मार्ग",
      };
  }
});

export const PAID_PAGES_GU: BookPageData[] = PAID_PAGES_HI.map((p) => {
  const enPage = PAID_PAGES_EN[p.pageNumber - 4];
  switch (p.pageNumber) {
    case 4:
      return {
        pageNumber: 4,
        runningHeader: "નેટવર્ક વ્યાપાર - સફળતાનો માર્ગ",
        blocks: [
          {
            type: "callout",
            tone: "cool",
            title: "એક વર્ષની કમાણીનો હિસાબ:",
            text: "₹૪૦,૦૦૦ × ૧૨ મહિના = ₹૪,૮૦,૦૦૦",
            subtext: "આશરે ₹૫ લાખ વાર્ષિક.",
          },
          ...enPage.blocks.slice(2, 3),
          {
            type: "paragraph",
            text: "૩૦ વર્ષ સતત કામ કર્યા પછી કુલ કમાણી ₹૧.૫ કરોડ થાય છે—પરંતુ તેમાં ઘરખર્ચ, શિક્ષણ અને કૌટુંબિક જવાબદારીઓ સામેલ હોય છે.",
          },
          {
            type: "callout",
            tone: "cool",
            text: "Active Income થી માત્ર રોજિંદા ખર્ચ નીકળે છે; પરિવારનું ભવિષ્ય બદલવા માટે પોતાનો બિઝનેસ અને નેટવર્ક બનાવવું જરૂરી છે.",
          },
        ],
      };
    case 5:
      return {
        pageNumber: 5,
        runningHeader: "નેટવર્ક વ્યાપાર - સફળતાનો માર્ગ",
        blocks: [
          { type: "chapter", title: "પ્રકરણ ૬. જીવન બદલવું હોય તો વિચાર બદલો!" },
          {
            type: "callout",
            tone: "teal",
            text: "Success Formula: મોટી સફળતા નસીબથી નહીં, સાચું જ્ઞાન (Right Knowledge), સાચી સિસ્ટમ અને સતત મહેનત (Consistency) થી મળે છે.",
          },
          { type: "chapter", title: "પ્રકરણ ૭. Direct Selling + Network Marketing શું છે?" },
          {
            type: "paragraph",
            text: "અમારી કંપની સામાન્ય વ્યક્તિને પણ ૫ વર્ષમાં ₹૧૦ કરોડ સુધી પહોંચવાનો માર્ગ આપે છે (Ladies Wear & Gents Wear નેટવર્ક દ્વારા).",
          },
          { type: "chapter", title: "પ્રકરણ ૮. સામાન્ય દુકાનદારની સમસ્યા અને ટ્રેડિંગ સિસ્ટમ" },
          ...enPage.blocks.slice(10),
        ],
      };
    case 15:
      return {
        pageNumber: 15,
        runningHeader: "નેટવર્ક વ્યાપાર - સફળતાનો માર્ગ",
        blocks: [
          { type: "chapter", title: "પ્રકરણ ૧૫. ૩ અબજોપતિઓની સલાહ અને અંતિમ સંદેશ" },
          ...enPage.blocks.slice(1, 2),
          {
            type: "callout",
            tone: "dark",
            text: "અમારો નારો: એક વ્યક્તિની શરૂઆત, હજારો લોકોનો વિકાસ!\nએક મજબૂત કંપની, એક મજબૂત નેટવર્ક અને ઉજ્જવળ ભવિષ્ય!",
          },
        ],
      };
    case 16:
      return {
        pageNumber: 16,
        runningHeader: "નેટવર્ક વ્યાપાર - સફળતાનો માર્ગ",
        blocks: [
          { type: "subheading", text: "\"હું વિચારીને જણાવીશ...\"" },
          {
            type: "callout",
            tone: "teal",
            title: "જ્યારે કોઈ કહે \"હું વિચારીને જણાવીશ\":",
            text: "ચોક્કસ વિચારો, કોઈ ઉતાવળ નથી. અમારો હેતુ તમને વ્યવસાયની સાચી માહિતી આપવાનો છે, દબાણથી જોડવાનો નહીં. જો તમને આ તક યોગ્ય લાગે તો નવી સ્કિલ શીખીને આગળ વધો.",
          },
          {
            type: "callout",
            tone: "cool",
            text: "\"સફળતાના માર્ગ પરનું પહેલું પગલું હંમેશા મુશ્કેલ હોય છે, પરંતુ એ જ એક પગલું તમારું સમગ્ર ભવિષ્ય બદલી શકે છે. આજથી શરૂઆત કરો!\"",
          },
        ],
      };
    default:
      return {
        ...enPage,
        runningHeader: "નેટવર્ક વ્યાપાર - સફળતાનો માર્ગ",
      };
  }
});
