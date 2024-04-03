// export default interface Repository<T, K> {
//   read(): T[]
//   readById(id: K): T | undefined
//   create(entity: T): T
//   update(entity: T): T
//   delete(entity: T): T
// }
export default interface Repository<T, K> {
  read(): Promise<T[] | undefined>
  readById(id: K): Promise<T | undefined>
  create(entity: T): Promise<T | undefined>
  update(entity: T): Promise<T | undefined>
  delete(entity: T): T
  
}