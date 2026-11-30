
function deepClone(value) {
    const cache = new WeakMap();
    const populated = new WeakSet();
    const populating = new WeakSet();
  
    function clone(value) {
      if (
        value === null ||
        (typeof value !== 'object' && typeof value !== 'function')
      ) {
        return value;
      }
  
      if (typeof value === 'function') {
        return value;
      }
  
      if (cache.has(value)) {
        return cache.get(value);
      }
  
      const tag = Object.prototype.toString.call(value);
      const isArray = Array.isArray(value);
  
      if (
        tag === '[object WeakMap]' ||
        tag === '[object WeakSet]' ||
        tag === '[object Promise]'
      ) {
        return value;
      }
  
      let copy;
      let bufferSource = null;
      let bufferCopy = null;
  
      if (isArray) {
        copy = [];
      } else if (tag === '[object Date]') {
        copy = new Date(value.getTime());
      } else if (tag === '[object RegExp]') {
        copy = new RegExp(value.source, value.flags);
      } else if (tag === '[object Map]') {
        copy = new Map();
      } else if (tag === '[object Set]') {
        copy = new Set();
      } else if (
        tag === '[object ArrayBuffer]' ||
        tag === '[object SharedArrayBuffer]'
      ) {
        copy = createBufferCopy(value);
      } else if (ArrayBuffer.isView(value)) {
        // Создаём буфер, но пока не копируем его свойства
        bufferSource = value.buffer;
        bufferCopy = createBufferCopy(bufferSource);
  
        if (tag === '[object DataView]') {
          copy = new DataView(
            bufferCopy,
            value.byteOffset,
            value.byteLength
          );
        } else {
          copy = new value.constructor(
            bufferCopy,
            value.byteOffset,
            value.length
          );
        }
      } else if (value instanceof Error) {
        copy = new Error();
      } else if (
        tag === '[object Number]' ||
        tag === '[object String]' ||
        tag === '[object Boolean]' ||
        tag === '[object Symbol]' ||
        tag === '[object BigInt]'
      ) {
        copy = Object(value.valueOf());
      } else {
        copy = Object.create(Object.getPrototypeOf(value));
      }
  
      // Сохраняем прототип
      const proto = Object.getPrototypeOf(value);
  
      if (Object.getPrototypeOf(copy) !== proto) {
        Object.setPrototypeOf(copy, proto);
      }
  
      // Регистрируем копию до рекурсивного обхода
      cache.set(value, copy);
  
      // Теперь можно безопасно копировать свойства буфера
      if (bufferSource) {
        copyOwnProperties(bufferSource, bufferCopy);
      }
  
      // Копируем содержимое Map
      if (tag === '[object Map]') {
        for (const [key, val] of value) {
          Map.prototype.set.call(
            copy,
            clone(key),
            clone(val)
          );
        }
      }
  
      // Копируем содержимое Set
      if (tag === '[object Set]') {
        for (const val of value) {
          Set.prototype.add.call(copy, clone(val));
        }
      }
  
      // Копируем собственные свойства
      copyOwnProperties(value, copy);
  
      return copy;
    }
  
    function createBufferCopy(buffer) {
      if (cache.has(buffer)) {
        return cache.get(buffer);
      }
  
      const copy = buffer.slice(0);
  
      cache.set(buffer, copy);
  
      return copy;
    }
  
    function isTypedArrayIndex(key, length) {
      if (typeof key !== 'string') {
        return false;
      }
  
      const index = Number(key);
  
      return (
        Number.isInteger(index) &&
        index >= 0 &&
        String(index) === key &&
        index < length
      );
    }
  
    function copyOwnProperties(source, target) {
      if (populated.has(source) || populating.has(source)) {
        return;
      }
  
      populating.add(source);
  
      const isArray = Array.isArray(source);
  
      const isTypedArray =
        ArrayBuffer.isView(source) &&
        Object.prototype.toString.call(source) !== '[object DataView]';
  
      const lengthDescriptor = isArray
        ? Object.getOwnPropertyDescriptor(source, 'length')
        : null;
  
      for (const key of Reflect.ownKeys(source)) {
        if (isArray && key === 'length') {
          continue;
        }
  
        if (
          isTypedArray &&
          isTypedArrayIndex(key, source.length)
        ) {
          continue;
        }
  
        const descriptor =
          Object.getOwnPropertyDescriptor(source, key);
  
        if (!descriptor) {
          continue;
        }
  
        if ('value' in descriptor) {
          Object.defineProperty(target, key, {
            ...descriptor,
            value: clone(descriptor.value),
          });
        } else {
          Object.defineProperty(target, key, descriptor);
        }
      }
  
      if (isArray && lengthDescriptor) {
        Object.defineProperty(target, 'length', {
          ...lengthDescriptor,
          value: source.length,
        });
      }
  
      populating.delete(source);
      populated.add(source);
    }
  
    return clone(value);
  }
  