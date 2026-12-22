'use strict';
/* Common foods, so everyday things can be logged without internet. Typical values per 100 g (or 100 ml where the last field says ml):
   English | Czech | kcal | protein | carbs | fat | usual portion | unit */
const BASICS = `Chicken breast, raw|Kuřecí prsa, syrová|120|22.5|0|2.6|150
Chicken breast, cooked|Kuřecí prsa, pečená|165|31|0|3.6|150
Chicken thigh, cooked|Kuřecí stehno, pečené|209|26|0|10.9|120
Chicken schnitzel, fried|Kuřecí řízek, smažený|250|19|13|13.5|150
Pork schnitzel, fried|Vepřový řízek, smažený|275|18|13|17|150
Turkey breast, raw|Krůtí prsa, syrová|114|23.7|0|1.5|150
Beef mince, 10% fat, raw|Mleté hovězí, 10 % tuku|176|20|0|10|150
Beef mince, 20% fat, raw|Mleté hovězí, 20 % tuku|254|17.2|0|20|150
Beef steak, sirloin, raw|Hovězí steak, syrový|150|22|0|6.5|200
Pork tenderloin, raw|Vepřová panenka, syrová|109|21|0|2.2|150
Pork neck, raw|Vepřová krkovice, syrová|200|18|0|14|150
Pork belly, raw|Vepřový bůček, syrový|518|9.3|0|53|100
Bacon|Slanina|417|12.6|1.3|40|30
Ham, lean|Šunka|107|18|1.5|3|50
Frankfurter|Párek|280|12|2.5|25|100
Grilling sausage|Klobása|320|14|2|28.5|150
Salami|Salám Vysočina|480|22|1|43|30
Liver pâté|Paštika|300|12|4|26|50
Salmon, raw|Losos, syrový|208|20.4|0|13.4|150
Trout, raw|Pstruh, syrový|141|20|0|6.6|150
Carp, raw|Kapr, syrový|127|17.8|0|5.6|200
Cod, raw|Treska, syrová|82|17.8|0|0.7|150
Tuna in water, drained|Tuňák ve vlastní šťávě|116|25.5|0|0.8|100
Prawns, cooked|Krevety, vařené|99|24|0.2|0.3|100
Egg, whole|Vejce|143|12.6|0.7|9.5|55
Egg white|Vaječný bílek|52|10.9|0.7|0.2|33
Milk, 1.5% fat|Mléko polotučné 1,5 %|46|3.4|4.8|1.5|250|ml
Milk, 3.5% fat|Mléko plnotučné 3,5 %|64|3.3|4.7|3.5|250|ml
Kefir, 1% fat|Kefír|42|3.4|4|1.1|250|ml
Yogurt, plain, 3% fat|Bílý jogurt 3 %|63|4.5|5.5|3|150
Greek yogurt, 0% fat|Řecký jogurt 0 %|57|10|3.8|0.2|140
Greek yogurt, 5% fat|Řecký jogurt 5 %|94|9|3.6|5|140
Skyr, plain|Skyr bílý|63|11|4|0.2|140
Quark, low fat|Tvaroh odtučněný|68|12.5|4|0.2|250
Quark, semi-fat|Tvaroh polotučný|100|11|4|4.5|250
Quark, soft, full fat|Tvaroh měkký tučný|140|9|3.5|10|250
Cottage cheese|Cottage sýr|98|11|3.4|4.3|150
Olomouc cheese|Olomoucké tvarůžky|125|28|1.5|0.6|100
Edam cheese, 30%|Eidam 30 %|262|29|1|16|50
Edam cheese, 45%|Eidam 45 %|340|25.5|1.5|26|50
Fried cheese|Smažený sýr|350|17|17|24|150
Mozzarella|Mozzarella|250|18|1.5|19|125
Hermelín cheese|Hermelín|310|18|1|26|50
Parmesan|Parmazán|400|34|3|29|20
Feta|Balkánský sýr, feta|264|14.2|4.1|21.3|50
Cream cheese|Čerstvý sýr, Lučina|250|7|4|23|30
Butter|Máslo|740|0.7|0.7|82|10
Sour cream, 15% fat|Zakysaná smetana 15 %|163|3|4|15|50
Whipping cream, 31% fat|Smetana ke šlehání 31 %|300|2.3|3.2|31|50|ml
Whey protein powder|Syrovátkový protein|390|76|8|6|30
Tofu, firm|Tofu|144|15|3|8.5|100
Tempeh|Tempeh|192|20|8|11|100
Seitan|Seitan, klaso|145|24|8|2|100
White bread roll|Rohlík|290|9|57|2.5|43
Kaiser roll|Houska, kaiserka|280|9|56|2|60
Bread, rye and wheat|Chléb Šumava|245|8|49|1.2|50
Wholemeal bread|Celozrnný chléb|247|10|41|3.4|50
Toast bread|Toustový chléb|265|8.5|49|3.5|25
Sweet braided bread|Vánočka|330|8|52|10|60
Filled sweet bun|Koláč|320|7|50|10|70
Doughnut|Kobliha|390|6.5|46|20|60
Rice, white, dry|Rýže bílá, suchá|360|7|79|0.7|80
Rice, white, cooked|Rýže bílá, vařená|130|2.7|28|0.3|200
Rice, brown, cooked|Rýže natural, vařená|123|2.7|25.6|1|200
Pasta, dry|Těstoviny, suché|359|12.5|72|1.5|80
Pasta, cooked|Těstoviny, vařené|158|5.8|31|0.9|200
Potatoes, raw|Brambory, syrové|77|2|15.5|0.1|250
Potatoes, boiled|Brambory, vařené|80|1.8|17|0.1|250
Mashed potatoes|Bramborová kaše|100|2|15|3.7|250
Chips, fried|Hranolky|312|3.4|38|15|150
Sweet potato, raw|Batáty, syrové|86|1.6|17|0.1|200
Bread dumplings|Houskový knedlík|225|7|46|1.3|150
Potato dumplings|Bramborový knedlík|170|4.5|36|0.7|150
Fruit dumplings|Ovocné knedlíky|210|6|38|4|300
Couscous, dry|Kuskus, suchý|360|12.8|72|0.6|80
Bulgur, dry|Bulgur, suchý|342|12.3|63|1.3|80
Quinoa, dry|Quinoa, suchá|368|14|57|6|80
Buckwheat, dry|Pohanka, suchá|343|13|62|3.4|80
Oats|Ovesné vločky|372|13.5|59|7|60
Muesli|Müsli|390|9|64|10|60
Cornflakes|Kukuřičné lupínky|375|7|84|0.9|40
Flour, white|Hladká mouka|350|10|73|1.2|100
Tortilla wrap|Tortilla|310|8|51|7.5|62
Lentils, dry|Čočka, suchá|345|24.6|52|1.1|80
Lentils, cooked|Čočka, vařená|116|9|16.5|0.4|200
Chickpeas, cooked|Cizrna, vařená|164|8.9|20|2.6|150
Red beans, canned|Červené fazole, konzerva|105|7|15|0.6|150
Peas, green|Hrášek|81|5.4|10|0.4|100
Sweetcorn, canned|Kukuřice, konzerva|86|3|16|1.3|100
Apple|Jablko|52|0.3|13.8|0.2|170
Banana|Banán|89|1.1|22.8|0.3|120
Orange|Pomeranč|47|0.9|11.8|0.1|150
Mandarin|Mandarinka|53|0.8|13.3|0.3|80
Pear|Hruška|57|0.4|15|0.1|170
Grapes|Hroznové víno|69|0.7|18|0.2|150
Strawberries|Jahody|32|0.7|7.7|0.3|150
Blueberries|Borůvky|57|0.7|14.5|0.3|125
Raspberries|Maliny|52|1.2|12|0.7|125
Kiwi|Kiwi|61|1.1|14.7|0.5|75
Avocado|Avokádo|160|2|8.5|14.7|100
Tomato|Rajče|18|0.9|3.9|0.2|120
Cucumber|Okurka|15|0.7|3.6|0.1|150
Bell pepper|Paprika|31|1|6|0.3|150
Carrot|Mrkev|41|0.9|9.6|0.2|80
Broccoli|Brokolice|34|2.8|6.6|0.4|200
Cauliflower|Květák|25|1.9|5|0.3|200
Spinach|Špenát|23|2.9|3.6|0.4|100
Lettuce|Hlávkový salát|15|1.4|2.9|0.2|80
Onion|Cibule|40|1.1|9.3|0.1|80
Cabbage|Zelí bílé|25|1.3|5.8|0.1|150
Sauerkraut, stewed|Dušené zelí|75|1.3|10|3.3|150
Mushrooms|Žampiony|22|3.1|3.3|0.3|100
Olive oil|Olivový olej|884|0|0|100|10
Rapeseed oil|Řepkový olej|884|0|0|100|10
Lard|Sádlo|900|0|0|100|10
Mayonnaise|Majonéza|680|1|2|75|20
Tartar sauce|Tatarská omáčka|480|1|6|50|40
Ketchup|Kečup|105|1.3|24|0.2|20
Mustard|Hořčice|110|5|10|5|15
Peanut butter|Arašídové máslo|600|25|15|50|20
Peanuts|Arašídy|585|25|16|49|30
Almonds|Mandle|579|21|21.6|50|30
Walnuts|Vlašské ořechy|654|15|13.7|65|30
Cashews|Kešu|553|18|30|44|30
Honey|Med|320|0.3|80|0|20
Sugar|Cukr|400|0|100|0|5
Jam|Džem|245|0.4|60|0.1|20
Hazelnut spread|Lískooříšková pomazánka|539|6.3|57.5|30.9|15
Milk chocolate|Mléčná čokoláda|535|7.5|58|30|25
Dark chocolate, 70%|Hořká čokoláda 70 %|580|8|40|42|25
Potato crisps|Brambůrky|536|6.5|52|33|50
Ice cream, vanilla|Vanilková zmrzlina|207|3.5|24|11|100
Beef goulash|Hovězí guláš|125|11|4.5|7|250
Svíčková sauce with beef|Svíčková s hovězím|120|8|6|7|350
Garlic soup|Česneková polévka|40|1|6|1.4|300
Lentil soup|Čočková polévka|65|4|9|1.5|300
Chicken broth with noodles|Kuřecí vývar s nudlemi|35|2.5|3.5|1.2|300
Pizza, margherita|Pizza Margherita|250|11|32|8.5|350
Hamburger|Hamburger|255|13|24|12|200
Doner kebab in bread|Kebab v housce|215|11|20|10|350
Beer, 10°|Pivo výčepní 10°|38|0.4|3|0|500|ml
Beer, 12°|Pivo ležák 12°|46|0.5|3.8|0|500|ml
Non-alcoholic beer|Nealkoholické pivo|25|0.4|5.5|0|500|ml
Red wine|Červené víno|83|0.1|2.6|0|200|ml
White wine|Bílé víno|82|0.1|2.6|0|200|ml
Spirits, 40%|Destilát 40 %|225|0|0|0|40|ml
Cola|Kola|42|0|10.6|0|330|ml
Orange juice|Pomerančový džus|45|0.7|10.4|0.2|250|ml
Oat drink|Ovesný nápoj|45|0.8|7|1.4|250|ml
Cappuccino|Cappuccino|40|2.2|3.3|2|180|ml
Black coffee|Černá káva|2|0.1|0|0|200|ml`.split('\n').map(l => { const [n, br, k, p, c, f, srv, u] = l.split('|'); return { id: 'b-' + n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, ''), n, br, u: u || 'g', srv: +srv, b: { k: +k, p: +p, c: +c, f: +f } } });
