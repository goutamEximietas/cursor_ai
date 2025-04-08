'use strict';

module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    await queryInterface.addColumn('Users', 'manager', {
      type: Sequelize.STRING,
      allowNull: true,
    });
    await queryInterface.addColumn('Users', 'reportees', {
      type: Sequelize.ARRAY(Sequelize.STRING),
      allowNull: false,
      defaultValue: [],
    });
  },
  down: async (queryInterface: any, Sequelize: any) => {
    await queryInterface.removeColumn('Users', 'manager');
    await queryInterface.removeColumn('Users', 'reportees');
  },
};
