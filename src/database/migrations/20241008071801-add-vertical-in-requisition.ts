'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    // Add vertical column
    await queryInterface.addColumn('Requisitions', 'vertical', {
      type: Sequelize.STRING,
      allowNull: false,
      defaultValue: 'Default',
    });
  },
  down: async (queryInterface: any, Sequelize: any) => {
    // Remove vertical column
    await queryInterface.removeColumn('Requisitions', 'vertical');
  },
};
