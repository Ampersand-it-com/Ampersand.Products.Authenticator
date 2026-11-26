'use strict';
// Localization: the key is the English text itself; ru/uk dictionaries translate it. Missing key -> English.
const I18n = (() => {
  const STORAGE_KEY = 'ampersand.authenticator.lang';
  const LANGS = { en: 'English', uk: 'Українська', ru: 'Русский' };

  const ru = {
    'Search by service or account  ( / )': 'Поиск по сервису или аккаунту  ( / )',
    '+ Add': '+ Добавить',
    'Import': 'Импорт',
    'Export': 'Экспорт',
    'Vault password': 'Пароль на хранилище',
    'Language': 'Язык',
    'Nothing here yet': 'Пока пусто',
    'Add a key manually, paste a QR screenshot with <b>Ctrl+V</b>,<br>drop an image or file here, or import an export from Google Authenticator.':
      'Добавь ключ вручную, вставь скриншот QR-кода через <b>Ctrl+V</b>,<br>перетащи сюда картинку или файл, или импортируй экспорт из Google Authenticator.',
    '+ Add key': '+ Добавить ключ',
    'Nothing found': 'Ничего не нашлось',
    'All rights reserved': 'Все права защищены',
    'Privacy Policy': 'Политика конфиденциальности',
    'Terms of Use': 'Условия использования',
    'A product by Ampersand IT': 'Продукт Ampersand IT',
    'Vault is locked': 'Хранилище заблокировано',
    'Password': 'Пароль',
    'Unlock': 'Открыть',
    'Forgot the password — delete everything': 'Забыл пароль — удалить всё',
    'New key': 'Новый ключ',
    'Edit key': 'Изменить ключ',
    'Service': 'Сервис',
    'Account': 'Аккаунт',
    'Secret key (Base32)': 'Секретный ключ (Base32)',
    'Advanced': 'Дополнительно',
    'Type': 'Тип',
    'Time-based (TOTP)': 'По времени (TOTP)',
    'Counter-based (HOTP)': 'По счётчику (HOTP)',
    'Algorithm': 'Алгоритм',
    'Digits': 'Цифр',
    'Period, sec': 'Период, сек',
    'Counter': 'Счётчик',
    'Cancel': 'Отмена',
    'Save': 'Сохранить',
    'Import keys': 'Импорт ключей',
    '<b>Drop here</b> QR screenshots, a backup file (.json) or a list of links (.txt)':
      '<b>Перетащи сюда</b> скриншоты QR-кодов, файл резервной копии (.json) или список ссылок (.txt)',
    'or click to choose files · or just <b>Ctrl+V</b> a screenshot': 'или нажми, чтобы выбрать файлы · или просто <b>Ctrl+V</b> скриншот',
    '📷 Scan with camera': '📷 Сканировать камерой',
    '■ Stop camera': '■ Остановить камеру',
    'Hold the phone with the QR code up to the webcam. Several QR codes — just show them one by one.':
      'Поднеси телефон с QR-кодом к веб-камере. Несколько QR подряд — просто показывай по очереди.',
    'Or paste text: <span class="mono">otpauth://</span> links, <span class="mono">otpauth-migration://</span> (Google export), JSON':
      'Или вставь текст: ссылки <span class="mono">otpauth://</span>, <span class="mono">otpauth-migration://</span> (экспорт Google), JSON',
    'Recognize text': 'Распознать текст',
    'Google Authenticator: ⋮ → “Transfer accounts” → “Export accounts” → show the QR to the webcam. No camera — photograph the QR with another phone and drop the photo here. Microsoft Authenticator has no export: accounts move here only via the services\' original QR codes.':
      'Google Authenticator: ⋮ → «Перенести аккаунты» → «Экспортировать аккаунты» → покажи QR веб-камере. Нет камеры — сфотографируй QR другим телефоном и перетащи фото сюда. Microsoft Authenticator экспорт не даёт: сюда переносится только через исходные QR-коды сервисов.',
    'Import ({n})': 'Импортировать ({n})',
    'Found: {n}': 'Найдено: {n}',
    'Export keys': 'Экспорт ключей',
    'The export contains your secrets: whoever gets them gets your codes. Keep the file password-protected.':
      'В экспорте лежат секреты: кто их получит — получит твои коды. Храни файл с паролем.',
    'All accounts': 'Все аккаунты',
    'selected {n} of {total}': 'выбрано {n} из {total}',
    'Backup file (.json)': 'Файл резервной копии (.json)',
    'A full copy that imports back here. With a password it is encrypted with AES-256.':
      'Полная копия, импортируется сюда обратно. С паролем — зашифрован AES-256.',
    'Password for the file (recommended)': 'Пароль на файл (рекомендуется)',
    'Download .json': 'Скачать .json',
    'QR for Google Authenticator': 'QR для Google Authenticator',
    'Google Authenticator → “+” → “Scan a QR code”. If there are several codes, scan them one by one.':
      'Google Authenticator → «+» → «Сканировать QR-код». Если кодов несколько — сканируй по очереди.',
    'Show QR': 'Показать QR',
    'Microsoft Authenticator and others': 'Microsoft Authenticator и другие',
    'Microsoft Authenticator does not import in bulk — each account in the list has a <b>QR</b> button, scan them one by one. A list of <span class="mono">otpauth://</span> links is understood by Aegis, 2FAS, Bitwarden, KeePassXC.':
      'Microsoft Authenticator пачкой не импортирует — у каждого аккаунта в списке есть кнопка <b>QR</b>, сканируй по одному. Список ссылок <span class="mono">otpauth://</span> понимают Aegis, 2FAS, Bitwarden, KeePassXC.',
    'Download links .txt': 'Скачать ссылки .txt',
    'Scan it in Google / Microsoft Authenticator. This is a secret — do not show it to anyone.':
      'Сканируй в Google / Microsoft Authenticator. Это секрет — не показывай чужим.',
    'Copy': 'Копировать',
    'Key': 'Ключ',
    'New password': 'Новый пароль',
    'Repeat': 'Ещё раз',
    'Auto-lock': 'Автоблокировка',
    'Never': 'Не блокировать',
    'After 5 minutes of inactivity': 'Через 5 минут бездействия',
    'After 15 minutes': 'Через 15 минут',
    'After an hour': 'Через час',
    'Remove password': 'Убрать пароль',
    'Lock': 'Заблокировать',
    'Save password': 'Сохранить пароль',
    'Failed to load {src}': 'Не удалось загрузить {src}',
    'QR library failed to load': 'Библиотека QR не загрузилась',
    'QR library is missing (no internet and no copy in lib/)': 'Нет библиотеки QR (нет интернета и нет копии в lib/)',
    'Failed to save: {msg}': 'Не удалось сохранить: {msg}',
    'Untitled': 'Без названия',
    'Click to copy': 'Нажми, чтобы скопировать',
    'Next code (counter +1)': 'Следующий код (счётчик +1)',
    'QR code to move to a phone': 'QR-код для переноса на телефон',
    'Edit': 'Изменить',
    'Delete': 'Удалить',
    'Error: {msg}': 'Ошибка: {msg}',
    'next {code}': 'далее {code}',
    'Code for {name} copied': 'Код {name} скопирован',
    'Drag to reorder': 'Перетащи, чтобы поменять порядок',
    'Sorting is unavailable while searching': 'Сортировка недоступна во время поиска',
    'Delete “{name}”?\n\nWithout a backup the key cannot be restored, and you will not be able to sign in to the service with a code.':
      'Удалить «{name}»?\n\nБез резервной копии ключ не восстановить, и войти в сервис по коду станет нельзя.',
    'Deleted': 'Удалено',
    'Enter a service or an account': 'Укажи сервис или аккаунт',
    'Saved': 'Сохранено',
    'A key with this secret already exists. Add it again?': 'Ключ с таким секретом уже есть. Добавить ещё раз?',
    'Added: {name}': 'Добавлено: {name}',
    'Keys added: {n}': 'Добавлено ключей: {n}',
    'entry': 'запись',
    'Google: QR {i} of {n} — do not forget the rest': 'Google: QR {i} из {n} — не забудь остальные',
    'Backup file password': 'Пароль от файла резервной копии',
    'Import of the encrypted file was cancelled': 'Импорт зашифрованного файла отменён',
    'Encrypted Aegis export is not supported — export without encryption': 'Зашифрованный экспорт Aegis не поддерживается — экспортируй без шифрования',
    'Unknown JSON format': 'Незнакомый формат JSON',
    'No otpauth:// links found — if this is just a key, add it via “+ Add”': 'Не нашёл ни одной ссылки otpauth:// — если это просто ключ, добавь его через «+ Добавить»',
    'clipboard': 'вставка',
    'camera': 'камера',
    'No QR code found in the image': 'QR-код не найден на картинке',
    'Camera unavailable: {msg}': 'Камера недоступна: {msg}',
    'access denied': 'доступ запрещён',
    'camera not found': 'камера не найдена',
    'the browser does not allow camera access': 'браузер не даёт доступ к камере',
    'QR codes read: {n}. Show the next one.': 'Считано QR: {n}. Показывай следующий.',
    'Looking for a QR code…': 'Ищу QR-код…',
    'QR codes read: {n}, accounts found: {m}.': 'Считано QR: {n}, найдено аккаунтов: {m}.',
    'already added': 'уже есть',
    'The file has no password: anyone who opens it will see all keys. Continue?': 'Файл без пароля: любой, кто его откроет, увидит все ключи. Продолжить?',
    'File saved to Downloads': 'Файл сохранён в «Загрузки»',
    'otpauth:// links store keys in plain text. Continue?': 'Ссылки otpauth:// хранят ключи открытым текстом. Продолжить?',
    'Google Authenticator does not support a period other than 30 s or 7 digits — skipped: {list}. Move them via the QR button on the account into another app.':
      'Google Authenticator не поддерживает период ≠ 30 сек или 7 цифр — пропущены: {list}. Их перенеси через кнопку QR у аккаунта в другое приложение.',
    'Preparing QR…': 'Готовлю QR…',
    '{msg}. The link and the key below can be copied manually.': '{msg}. Ссылку и ключ ниже можно скопировать вручную.',
    'Link copied': 'Ссылка скопирована',
    'Key copied': 'Ключ скопирован',
    '✅ The vault is encrypted with a password (AES-256). You can change the password.': '✅ Хранилище зашифровано паролем (AES-256). Можно сменить пароль.',
    'There is no password now: keys are stored in the browser in plain text. Set a password so the codes cannot be opened without it.':
      'Сейчас пароля нет: ключи лежат в хранилище браузера открытым текстом. Поставь пароль — тогда без него коды не открыть.',
    'At least 4 characters': 'Минимум 4 символа',
    'Passwords do not match': 'Пароли не совпадают',
    'Password set': 'Пароль установлен',
    'Remove the password? Keys will be stored unencrypted.': 'Убрать пароль? Ключи будут храниться без шифрования.',
    'Password removed': 'Пароль убран',
    'Delete ALL keys from this browser? They can only be restored from a backup.': 'Удалить ВСЕ ключи из этого браузера? Восстановить можно будет только из резервной копии.',
    'Are you sure? This cannot be undone.': 'Точно? Это необратимо.',
    'Nothing to export': 'Нечего экспортировать',
    'The browser does not provide cryptography on this page. Open index.html directly as a file or via https/localhost.':
      'Браузер не даёт криптографию на этой странице. Открой index.html напрямую файлом или через https/localhost.',
    'Invalid character in the secret: “{ch}”': 'Недопустимый символ в секрете: «{ch}»',
    'Empty or too short secret': 'Пустой или слишком короткий секрет',
    'Unsupported type: {type}': 'Тип не поддерживается: {type}',
    'Unsupported algorithm: {alg}': 'Алгоритм не поддерживается: {alg}',
    'Digits must be 6–8, not {d}': 'Цифр должно быть 6–8, а не {d}',
    'Period must be 1–3600 seconds': 'Период должен быть 1–3600 секунд',
    'This is not an otpauth:// link': 'Это не ссылка otpauth://',
    'Corrupted export data': 'Повреждённые данные экспорта',
    'Unknown export data format': 'Неизвестный формат данных экспорта',
    'This is not a Google Authenticator export link': 'Это не ссылка экспорта Google Authenticator',
    'no secret': 'нет секрета',
    'Wrong password': 'Неверный пароль',
    '← Back to Authenticator': '← Назад в Authenticator',
  };

  const uk = {
    'Search by service or account  ( / )': 'Пошук за сервісом або акаунтом  ( / )',
    '+ Add': '+ Додати',
    'Import': 'Імпорт',
    'Export': 'Експорт',
    'Vault password': 'Пароль на сховище',
    'Language': 'Мова',
    'Nothing here yet': 'Поки порожньо',
    'Add a key manually, paste a QR screenshot with <b>Ctrl+V</b>,<br>drop an image or file here, or import an export from Google Authenticator.':
      'Додай ключ вручну, встав скриншот QR-коду через <b>Ctrl+V</b>,<br>перетягни сюди зображення чи файл або імпортуй експорт із Google Authenticator.',
    '+ Add key': '+ Додати ключ',
    'Nothing found': 'Нічого не знайдено',
    'All rights reserved': 'Усі права захищено',
    'Privacy Policy': 'Політика конфіденційності',
    'Terms of Use': 'Умови використання',
    'A product by Ampersand IT': 'Продукт Ampersand IT',
    'Vault is locked': 'Сховище заблоковано',
    'Password': 'Пароль',
    'Unlock': 'Відкрити',
    'Forgot the password — delete everything': 'Забув пароль — видалити все',
    'New key': 'Новий ключ',
    'Edit key': 'Змінити ключ',
    'Service': 'Сервіс',
    'Account': 'Акаунт',
    'Secret key (Base32)': 'Секретний ключ (Base32)',
    'Advanced': 'Додатково',
    'Type': 'Тип',
    'Time-based (TOTP)': 'За часом (TOTP)',
    'Counter-based (HOTP)': 'За лічильником (HOTP)',
    'Algorithm': 'Алгоритм',
    'Digits': 'Цифр',
    'Period, sec': 'Період, с',
    'Counter': 'Лічильник',
    'Cancel': 'Скасувати',
    'Save': 'Зберегти',
    'Import keys': 'Імпорт ключів',
    '<b>Drop here</b> QR screenshots, a backup file (.json) or a list of links (.txt)':
      '<b>Перетягни сюди</b> скриншоти QR-кодів, файл резервної копії (.json) або список посилань (.txt)',
    'or click to choose files · or just <b>Ctrl+V</b> a screenshot': 'або натисни, щоб вибрати файли · або просто <b>Ctrl+V</b> скриншот',
    '📷 Scan with camera': '📷 Сканувати камерою',
    '■ Stop camera': '■ Зупинити камеру',
    'Hold the phone with the QR code up to the webcam. Several QR codes — just show them one by one.':
      'Піднеси телефон із QR-кодом до вебкамери. Кілька QR поспіль — просто показуй по черзі.',
    'Or paste text: <span class="mono">otpauth://</span> links, <span class="mono">otpauth-migration://</span> (Google export), JSON':
      'Або встав текст: посилання <span class="mono">otpauth://</span>, <span class="mono">otpauth-migration://</span> (експорт Google), JSON',
    'Recognize text': 'Розпізнати текст',
    'Google Authenticator: ⋮ → “Transfer accounts” → “Export accounts” → show the QR to the webcam. No camera — photograph the QR with another phone and drop the photo here. Microsoft Authenticator has no export: accounts move here only via the services\' original QR codes.':
      'Google Authenticator: ⋮ → «Перенести облікові записи» → «Експортувати облікові записи» → покажи QR вебкамері. Немає камери — сфотографуй QR іншим телефоном і перетягни фото сюди. Microsoft Authenticator експорту не має: сюди переноситься лише через початкові QR-коди сервісів.',
    'Import ({n})': 'Імпортувати ({n})',
    'Found: {n}': 'Знайдено: {n}',
    'Export keys': 'Експорт ключів',
    'The export contains your secrets: whoever gets them gets your codes. Keep the file password-protected.':
      'В експорті лежать секрети: хто їх отримає — отримає твої коди. Зберігай файл із паролем.',
    'All accounts': 'Усі акаунти',
    'selected {n} of {total}': 'вибрано {n} з {total}',
    'Backup file (.json)': 'Файл резервної копії (.json)',
    'A full copy that imports back here. With a password it is encrypted with AES-256.':
      'Повна копія, імпортується сюди назад. З паролем — зашифрована AES-256.',
    'Password for the file (recommended)': 'Пароль на файл (рекомендовано)',
    'Download .json': 'Завантажити .json',
    'QR for Google Authenticator': 'QR для Google Authenticator',
    'Google Authenticator → “+” → “Scan a QR code”. If there are several codes, scan them one by one.':
      'Google Authenticator → «+» → «Сканувати QR-код». Якщо кодів кілька — скануй по черзі.',
    'Show QR': 'Показати QR',
    'Microsoft Authenticator and others': 'Microsoft Authenticator та інші',
    'Microsoft Authenticator does not import in bulk — each account in the list has a <b>QR</b> button, scan them one by one. A list of <span class="mono">otpauth://</span> links is understood by Aegis, 2FAS, Bitwarden, KeePassXC.':
      'Microsoft Authenticator не імпортує пакетом — у кожного акаунта в списку є кнопка <b>QR</b>, скануй по одному. Список посилань <span class="mono">otpauth://</span> розуміють Aegis, 2FAS, Bitwarden, KeePassXC.',
    'Download links .txt': 'Завантажити посилання .txt',
    'Scan it in Google / Microsoft Authenticator. This is a secret — do not show it to anyone.':
      'Скануй у Google / Microsoft Authenticator. Це секрет — не показуй стороннім.',
    'Copy': 'Копіювати',
    'Key': 'Ключ',
    'New password': 'Новий пароль',
    'Repeat': 'Ще раз',
    'Auto-lock': 'Автоблокування',
    'Never': 'Не блокувати',
    'After 5 minutes of inactivity': 'Через 5 хвилин бездіяльності',
    'After 15 minutes': 'Через 15 хвилин',
    'After an hour': 'Через годину',
    'Remove password': 'Прибрати пароль',
    'Lock': 'Заблокувати',
    'Save password': 'Зберегти пароль',
    'Failed to load {src}': 'Не вдалося завантажити {src}',
    'QR library failed to load': 'Бібліотека QR не завантажилася',
    'QR library is missing (no internet and no copy in lib/)': 'Немає бібліотеки QR (немає інтернету і немає копії в lib/)',
    'Failed to save: {msg}': 'Не вдалося зберегти: {msg}',
    'Untitled': 'Без назви',
    'Click to copy': 'Натисни, щоб скопіювати',
    'Next code (counter +1)': 'Наступний код (лічильник +1)',
    'QR code to move to a phone': 'QR-код для перенесення на телефон',
    'Edit': 'Змінити',
    'Delete': 'Видалити',
    'Error: {msg}': 'Помилка: {msg}',
    'next {code}': 'далі {code}',
    'Code for {name} copied': 'Код {name} скопійовано',
    'Drag to reorder': 'Перетягни, щоб змінити порядок',
    'Sorting is unavailable while searching': 'Сортування недоступне під час пошуку',
    'Delete “{name}”?\n\nWithout a backup the key cannot be restored, and you will not be able to sign in to the service with a code.':
      'Видалити «{name}»?\n\nБез резервної копії ключ не відновити, і увійти в сервіс за кодом стане неможливо.',
    'Deleted': 'Видалено',
    'Enter a service or an account': 'Вкажи сервіс або акаунт',
    'Saved': 'Збережено',
    'A key with this secret already exists. Add it again?': 'Ключ із таким секретом уже є. Додати ще раз?',
    'Added: {name}': 'Додано: {name}',
    'Keys added: {n}': 'Додано ключів: {n}',
    'entry': 'запис',
    'Google: QR {i} of {n} — do not forget the rest': 'Google: QR {i} з {n} — не забудь решту',
    'Backup file password': 'Пароль від файлу резервної копії',
    'Import of the encrypted file was cancelled': 'Імпорт зашифрованого файлу скасовано',
    'Encrypted Aegis export is not supported — export without encryption': 'Зашифрований експорт Aegis не підтримується — експортуй без шифрування',
    'Unknown JSON format': 'Незнайомий формат JSON',
    'No otpauth:// links found — if this is just a key, add it via “+ Add”': 'Не знайдено жодного посилання otpauth:// — якщо це просто ключ, додай його через «+ Додати»',
    'clipboard': 'вставка',
    'camera': 'камера',
    'No QR code found in the image': 'QR-код на зображенні не знайдено',
    'Camera unavailable: {msg}': 'Камера недоступна: {msg}',
    'access denied': 'доступ заборонено',
    'camera not found': 'камеру не знайдено',
    'the browser does not allow camera access': 'браузер не дає доступу до камери',
    'QR codes read: {n}. Show the next one.': 'Зчитано QR: {n}. Показуй наступний.',
    'Looking for a QR code…': 'Шукаю QR-код…',
    'QR codes read: {n}, accounts found: {m}.': 'Зчитано QR: {n}, знайдено акаунтів: {m}.',
    'already added': 'вже є',
    'The file has no password: anyone who opens it will see all keys. Continue?': 'Файл без пароля: будь-хто, хто його відкриє, побачить усі ключі. Продовжити?',
    'File saved to Downloads': 'Файл збережено в «Завантаження»',
    'otpauth:// links store keys in plain text. Continue?': 'Посилання otpauth:// зберігають ключі відкритим текстом. Продовжити?',
    'Google Authenticator does not support a period other than 30 s or 7 digits — skipped: {list}. Move them via the QR button on the account into another app.':
      'Google Authenticator не підтримує період ≠ 30 с або 7 цифр — пропущено: {list}. Перенеси їх через кнопку QR в акаунта в інший застосунок.',
    'Preparing QR…': 'Готую QR…',
    '{msg}. The link and the key below can be copied manually.': '{msg}. Посилання і ключ нижче можна скопіювати вручну.',
    'Link copied': 'Посилання скопійовано',
    'Key copied': 'Ключ скопійовано',
    '✅ The vault is encrypted with a password (AES-256). You can change the password.': '✅ Сховище зашифроване паролем (AES-256). Пароль можна змінити.',
    'There is no password now: keys are stored in the browser in plain text. Set a password so the codes cannot be opened without it.':
      'Зараз пароля немає: ключі лежать у сховищі браузера відкритим текстом. Постав пароль — тоді без нього коди не відкрити.',
    'At least 4 characters': 'Щонайменше 4 символи',
    'Passwords do not match': 'Паролі не збігаються',
    'Password set': 'Пароль встановлено',
    'Remove the password? Keys will be stored unencrypted.': 'Прибрати пароль? Ключі зберігатимуться без шифрування.',
    'Password removed': 'Пароль прибрано',
    'Delete ALL keys from this browser? They can only be restored from a backup.': 'Видалити ВСІ ключі з цього браузера? Відновити можна буде лише з резервної копії.',
    'Are you sure? This cannot be undone.': 'Точно? Це незворотно.',
    'Nothing to export': 'Нічого експортувати',
    'The browser does not provide cryptography on this page. Open index.html directly as a file or via https/localhost.':
      'Браузер не надає криптографію на цій сторінці. Відкрий index.html напряму файлом або через https/localhost.',
    'Invalid character in the secret: “{ch}”': 'Неприпустимий символ у секреті: «{ch}»',
    'Empty or too short secret': 'Порожній або надто короткий секрет',
    'Unsupported type: {type}': 'Тип не підтримується: {type}',
    'Unsupported algorithm: {alg}': 'Алгоритм не підтримується: {alg}',
    'Digits must be 6–8, not {d}': 'Цифр має бути 6–8, а не {d}',
    'Period must be 1–3600 seconds': 'Період має бути 1–3600 секунд',
    'This is not an otpauth:// link': 'Це не посилання otpauth://',
    'Corrupted export data': 'Пошкоджені дані експорту',
    'Unknown export data format': 'Невідомий формат даних експорту',
    'This is not a Google Authenticator export link': 'Це не посилання експорту Google Authenticator',
    'no secret': 'немає секрету',
    'Wrong password': 'Неправильний пароль',
    '← Back to Authenticator': '← Назад до Authenticator',
  };

  const dicts = { ru, uk };

  function detect() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (LANGS[saved]) return saved;
    } catch { /* storage unavailable */ }
    for (const l of navigator.languages || [navigator.language || 'en']) {
      const code = String(l).slice(0, 2).toLowerCase();
      if (code === 'uk' || code === 'ru' || code === 'en') return code;
    }
    return 'en';
  }

  let lang = detect();
  const listeners = [];

  function t(key, vars) {
    let s = (dicts[lang] && dicts[lang][key]) || key;
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
    return s;
  }

  // Static markup: data-i18n (text), data-i18n-html (trusted markup from the dictionary), data-i18n-placeholder, data-i18n-title.
  function apply(root = document) {
    document.documentElement.lang = lang;
    root.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
    root.querySelectorAll('[data-i18n-html]').forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
    root.querySelectorAll('[data-i18n-placeholder]').forEach(el => { el.placeholder = t(el.dataset.i18nPlaceholder); });
    root.querySelectorAll('[data-i18n-title]').forEach(el => { el.title = t(el.dataset.i18nTitle); });
    root.querySelectorAll('[data-lang-only]').forEach(el => { el.hidden = el.dataset.langOnly !== lang; });
  }

  function set(next) {
    if (!LANGS[next] || next === lang) return;
    lang = next;
    try { localStorage.setItem(STORAGE_KEY, lang); } catch { /* ignore */ }
    apply();
    selects.forEach(s => { s.value = lang; });
    listeners.forEach(fn => fn(lang));
  }
  const selects = [];

  // Fills a <select> with the languages and keeps it in sync.
  function bindSelect(select) {
    select.replaceChildren(...Object.entries(LANGS).map(([code, name]) => {
      const o = document.createElement('option');
      o.value = code;
      o.textContent = name;
      return o;
    }));
    select.value = lang;
    selects.push(select);
    select.addEventListener('change', () => set(select.value));
  }

  return { t, apply, set, bindSelect, onChange: fn => listeners.push(fn), get lang() { return lang; } };
})();
const t = I18n.t;
