import { userModel } from './userModel.js';

/**
 * @param {import('mongoose').Connection} connection
 * @returns {import('../application/ports.js').Users}
 */
export function createMongoUsers(connection) {
  const User = userModel(connection);
  return {
    async findCredentials(email) {
      const user = await User.findOne({ email }).select('+passwordHash').lean();
      return user && { user: toUser(user), passwordHash: user.passwordHash };
    },
    async findById(id) {
      const user = await User.findById(id).lean();
      return user && toUser(user);
    },
    async findByIds(ids) {
      const users = await User.find({ _id: { $in: ids } }).lean();
      return users.map(toUser);
    },
  };
}

/**
 * @param {Omit<import('../application/ports.js').User, 'id'> & { _id: import('mongoose').Types.ObjectId }} stored
 * @returns {import('../application/ports.js').User}
 */
const toUser = ({ _id, name, email, role }) => ({ id: _id.toString(), name, email, role });
