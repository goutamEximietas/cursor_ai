'use strict';

import { ADMIN_USER_EMAIL } from '../../utils/constants.utils';

module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    await queryInterface.addColumn('Users', 'createdBy', {
      type: Sequelize.STRING,
      allowNull: false,
      defaultValue: ADMIN_USER_EMAIL,
    });
    await queryInterface.addColumn('Users', 'updatedBy', {
      type: Sequelize.STRING,
      allowNull: true,
      defaultValue: null,
    });
    await queryInterface.addColumn('Users', 'createdAt', {
      allowNull: false,
      type: Sequelize.DATE,
      defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
    });
    await queryInterface.addColumn('Users', 'updatedAt', {
      allowNull: false,
      type: Sequelize.DATE,
      defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
    });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    await queryInterface.removeColumn('Users', 'createdBy');
    await queryInterface.removeColumn('Users', 'updatedBy');
    await queryInterface.removeColumn('Users', 'updatedAt');
    await queryInterface.removeColumn('Users', 'createdAt');
  },
};
