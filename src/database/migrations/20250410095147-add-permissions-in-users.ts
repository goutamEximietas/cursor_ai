'use strict';

module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    await queryInterface.addColumn('Users', 'permissions', {
      type: Sequelize.ARRAY(Sequelize.STRING),
      allowNull: false,
      defaultValue: [],
    });
  },
  down: async (queryInterface: any, Sequelize: any) => {
    await queryInterface.removeColumn('Users', 'permissions');
  },
};
