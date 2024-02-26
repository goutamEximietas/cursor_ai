// export default interface Repository<T, K> {
//   read(): T[]
//   readById(id: K): T | undefined
//   create(entity: T): T
//   update(entity: T): T
//   delete(entity: T): T
// }
export default interface Repository<T, K> {
  read(): T[]
  readById(id: K): T | Promise<T | undefined> | undefined
  create(entity: T): T| Promise<T>
  update(entity: T): T| Promise<T | undefined>
  delete(entity: T): T
  
}