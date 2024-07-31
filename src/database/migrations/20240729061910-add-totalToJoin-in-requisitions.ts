'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    // Add totalToJoin column
    await queryInterface.addColumn('Requisitions', 'totalToJoin', {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 1,
    });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    // Remove totalToJoin column
    await queryInterface.removeColumn('Requisitions', 'totalToJoin');
  },
};
